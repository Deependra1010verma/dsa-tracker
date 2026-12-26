import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { randomUUID } from "node:crypto";
import { Duplex, Transform } from "node:stream";
import { Client } from "pg";
const exec = promisify(execFile);
export const limits = [
  "--network=none",
  "--pull=never",
  "--user=999:999",
  "--read-only",
  "--cap-drop=ALL",
  "--security-opt=no-new-privileges",
  "--memory=384m",
  "--memory-swap=384m",
  "--cpus=1",
  "--pids-limit=64",
  "--ulimit=core=0",
  "--no-healthcheck",
  "--log-driver=none",
  "--shm-size=16m",
  ...["/tmp", "/var/lib/postgresql/data"].map(
    (p) =>
      "--tmpfs=" +
      p +
      ":rw,nosuid,nodev,noexec,size=" +
      (p === "/tmp" ? 8 : 160) +
      "m,uid=999,gid=999,mode=700",
  ),
];
const boot = `set -e
initdb -D "$PGDATA" -A trust --no-sync --locale=C -E UTF8 >/dev/null
exec timeout -k 1 32 postgres -D "$PGDATA" -k /tmp -h 127.0.0.1 -F -c shared_buffers=16MB -c work_mem=2MB -c max_connections=10 -c max_parallel_workers=0 -c jit=off -c temp_file_limit=8192 -c statement_timeout=2000 -c lock_timeout=1200 -c idle_in_transaction_session_timeout=4000 -c timezone=UTC -c max_wal_size=64MB -c min_wal_size=32MB`;
// Only fixed commands reach Docker. Bind pg's wire socket to container-local loopback over stdio.
const bridge = `for i in {1..160};do if pg_isready -q -U postgres -h 127.0.0.1 && exec 3<>/dev/tcp/127.0.0.1/5432;then cat <&3 & cat >&3;wait;exit;fi;sleep .04;done;exit 1`;
async function localEngine() {
  if (process.env.DOCKER_HOST && !process.env.DOCKER_HOST.startsWith("unix://")) return false;
  const endpoint = await exec(
    "docker",
    ["context", "inspect", "--format", "{{.Endpoints.docker.Host}}"],
    { timeout: 2500 },
  );
  return endpoint.stdout.trim().startsWith("unix://");
}
export async function probe(image: string) {
  if (!/^sha256:[0-9a-f]{64}$/.test(image)) return false;
  try {
    if (!(await localEngine())) return false;
    return (
      await exec(
        "docker",
        ["run", "--rm", ...limits, "--entrypoint", "postgres", image, "--version"],
        { timeout: 5000 },
      )
    ).stdout.startsWith("postgres (PostgreSQL) 17.");
  } catch {
    return false;
  }
}
export async function isolated<T>(
  image: string,
  signal: AbortSignal,
  work: (open: (user: string, credential?:string) => Promise<Client>, name: string) => Promise<T>,
  persistence = false,
) {
  if (!/^sha256:[0-9a-f]{64}$/.test(image) || !(await localEngine()))
    throw Error("Local PostgreSQL image required.");
  // The Java peer shares only this container's network namespace. Require SCRAM
  // before opening TCP and never pass the bootstrap credential to the JVM.
  const password = persistence ? randomUUID() : "";
  const start = persistence
    ? boot.replace(
        "-A trust",
        "--auth-local=trust --auth-host=scram-sha-256 --pwfile=<(echo " + password + ")",
      ) +
      " -c shared_preload_libraries=pg_stat_statements -c pg_stat_statements.track=top -c deadlock_timeout=200ms"
    : boot;
  const name = "career-pg-" + randomUUID();
  const children = new Set<ReturnType<typeof spawn>>();
  const remove = () => exec("docker", ["rm", "-f", name], { timeout: 5000 }).catch(() => undefined);
  const stop = () => {
    for (const child of children) child.kill();
    void remove();
  };
  signal.throwIfAborted();
  signal.addEventListener("abort", stop, { once: true });
  async function open(user: string, credential=password) {
    signal.throwIfAborted();
    const child = spawn("docker", ["exec", "-i", name, "bash", "-c", bridge], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    children.add(child);
    child.stderr.resume();
    let bytes = 0;
    const bounded = new Transform({
      transform(data, _enc, cb) {
        bytes += data.length;
        if (bytes > 512 * 1024) {
          child.kill();
          cb(Error("Result exceeds 512 KiB. Add LIMIT."));
        } else cb(null, data);
      },
    });
    const stream = Object.assign(
      Duplex.from({ readable: child.stdout.pipe(bounded), writable: child.stdin }),
      {
        setNoDelay() {},
        connect() {
          queueMicrotask(() => stream.emit("connect"));
        },
      },
    );
    child.on("error", (e) => stream.destroy(e));
    child.once("close", () => {
      children.delete(child);
      stream.destroy();
    });
    const client = new Client({
      user,
      database: "postgres",
      host: "127.0.0.1",
      port: 5432,
      password:credential,
      ssl: false,
      stream: () => stream,
      connectionTimeoutMillis: 8500,
      query_timeout: 5500,
      types: { getTypeParser: () => (s: string) => s },
    });
    client.on("error", () => {});
    await client.connect();
    return client;
  }
  try {
    await exec(
      "docker",
      ["run", "--rm", "-d", "--name", name, ...limits, "--entrypoint", "bash", image, "-c", start],
      { timeout: 9000 },
    );
    if(process.env.NODE_ENV==="test") (await import("node:diagnostics_channel")).channel("careeros.test.exercise").publish({name,phase:"database"})
    return await work(open, name);
  } finally {
    signal.removeEventListener("abort", stop);
    for (const c of children) c.kill();
    await remove();
  }
}
export async function setup(open: (user: string) => Promise<Client>, sql: string, write: boolean) {
  const admin = await open("postgres");
  try {
    await admin.query(
      `REVOKE ALL ON DATABASE postgres FROM public;
 REVOKE CREATE ON SCHEMA public FROM public;
 CREATE ROLE learner LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
 GRANT CONNECT ON DATABASE postgres TO learner;
 ALTER ROLE learner SET search_path=public;
 ` +
        (write
          ? "GRANT TEMP ON DATABASE postgres TO learner;GRANT CREATE ON SCHEMA public TO learner;SET ROLE learner;"
          : "") +
        sql +
        ";" +
        (write ? "" : "GRANT SELECT ON ALL TABLES IN SCHEMA public TO learner;"),
    );
  } finally {
    await admin.end();
  }
}
