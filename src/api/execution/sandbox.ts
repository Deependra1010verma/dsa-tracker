import { checkoutSeeds,security, streams, monitoring } from "../boot/catalog.js";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { randomUUID } from "node:crypto";
import { spec, junitDriver, budgetFixture } from "./java.js";
import { validSource, gradingEdition, type Job, type Result, type Adapter } from "./contract.js";
const docker = promisify(execFile);
export const limits = [
  "--network=none",
  "--read-only",
  "--user=65532:65532",
  "--cap-drop=ALL",
  "--security-opt=no-new-privileges",
  "--pids-limit=64",
  "--cpus=1",
  "--memory=320m",
  "--memory-swap=320m",
  "--ulimit=nofile=128:128",
  "--ulimit=core=0",
  "--tmpfs=/work:rw,noexec,nosuid,nodev,size=32m,uid=65532,gid=65532,mode=700",
  "--workdir=/work",
  "--ipc=none",
  "--no-healthcheck",
  "--log-driver=none",
  "--pull=never",
  "--init",
  "--rm",
  "-i",
];
const script = `set -eu
umask 077
while IFS= read -r path; do
  [ -n "$path" ] || break
  mkdir -p -- "$(dirname "$path")"
  IFS= read -r payload
  printf '%s' "$payload" | base64 -d > "$path"
done
IFS= read -r input
printf '%s' "$input" | base64 -d > .input
export JAVA_TOOL_OPTIONS="-XX:ActiveProcessorCount=1 -XX:+UseSerialGC -XX:-UsePerfData -Djava.io.tmpdir=/work -Dfile.encoding=UTF-8 -Xmx128m -Xss512k"
export CLASSPATH=.:/opt/test/*
timeout -k 1 6 javac -proc:none --release 21 -encoding UTF-8 -d . $(find . -name '*.java') </dev/null || { rc=$?; [ $rc = 124 ] && exit 124; exit 65; }
if [ "$1" = compile ]; then exit 0; fi
if [ "$2" = junit ]; then timeout -k 1 4 java CheckSuite </dev/null >&2 || exit $?; fi
exec timeout -k 1 4 java -ea Judge < .input`;
const encode = (s: string) => Buffer.from(s).toString("base64");
export function compare(out: string, expected: string) {
  return out.replace(/\r\n/g, "\n").replace(/\n$/, "") === expected;
}
export function classify(exit: number | null, stderr: string): Result["status"] {
  if (exit === null || [125, 126, 127].includes(exit)) return "infrastructure";
  if (exit === 124) return "timeout";
  if (exit === 137 || stderr.includes("java.lang.OutOfMemoryError")) return "memory";
  if (exit === 65) return "compile";
  return exit === 0 ? "ran" : "runtime";
}
const command = (...args: string[]) => docker("docker", args, { timeout: 5000, maxBuffer: 8192 });
export class JavaContainer implements Adapter {
  constructor(readonly image: string) {
    if (!/^sha256:[a-f0-9]{64}$/.test(image)) throw Error("Pin the sandbox image ID");
  }
  async present() {
    try {
      const { stdout } = await command("image", "inspect", "--format", "{{.Id}}", this.image);
      return stdout.trim() === this.image;
    } catch {
      return false;
    }
  }
  async probe(boot = false, advanced = false) {
    const context = await command("context", "inspect", "--format", "{{.Endpoints.docker.Host}}");
    if (!context.stdout.startsWith("unix://") || process.env.DOCKER_HOST)
      throw Error("Use a local Unix socket context");
    const { stdout } = await command("info", "--format", "{{.OSType}} {{.SecurityOptions}}");
    if (!stdout.startsWith("linux ") || !stdout.includes("seccomp"))
      throw Error("Linux seccomp required");
    await command(
      "run",
      ...limits,
      "--entrypoint=/bin/bash",
      this.image,
      "-c",
      'test "$(id -u)" = 65532 && java -version 2>&1 | grep -q 21[.] && test -f /opt/test/junit-jupiter-engine-5.12.2.jar' +
        (boot
          ? " && test -f /opt/boot/spring-boot-3.5.8.jar && test -f /opt/boot/hibernate-core-6.6.36.Final.jar" +
            (advanced
              ? " && test -f /opt/advanced/Broker.class && test -x /opt/advanced/redis && test -f /opt/advanced/security/spring-security-web-6.5.7.jar"
              : "")
          : ""),
    );
  }
  async execute(job: Job, signal: AbortSignal): Promise<Result> {
    const task = spec(job.id);
    if (!task || !validSource(job.source) || (job.runtime !== "java21" || job.edition !== gradingEdition(job.id)))
      return { status: "infrastructure" };
    // The published check-then-decrement is racy even if the scheduler happens
    // to serialize every trial. Never award the unchanged example a pass.
    if (job.id === "java-inventory-race" && job.mode === "submit" &&
        job.source.files["Main.java"]?.replace(/\s+/g,"") === task.starter.files["Main.java"].replace(/\s+/g,"")) {
      if (signal.aborted) return {status:"cancelled"};
      return {status:"wrong", group:"The starter checks and decrements separately. Two callers can both see the last unit."};
    }
    const cases = job.mode === "submit" ? [task.sample, ...task.checks] : [task.sample];
    for (const [index, [input, expected]] of cases.entries()) {
      if (signal.aborted) return { status: "cancelled" };
      const response = await this.one(
        job,
        job.mode === "custom" ? job.source.input : input,
        signal,
      );
      const info =
        job.id.includes("desk-") && job.mode === "submit"
          ? {
              group:
                index === 0
                  ? "Example"
                  : job.id.startsWith("change-") && index <= 3
                    ? "Original contract"
                    : "Boundary and failure behavior",
            }
          : {};
      if (response.status !== "ran")
        return index ? { status: response.status, ...info } : { ...response, ...info };
      if (job.mode === "compile") return { status: "compiled" };
      if (job.mode === "custom") return response;
      if (!compare(response.stdout ?? "", expected))
        return index ? { status: "wrong", ...info } : { ...response, status: "wrong", ...info };
      if (job.mode === "run") return { ...response, status: "sample" };
    }
    return {
      status: "accepted",
      ...(job.id.includes("desk-")
        ? {
            group: job.id.startsWith("change-")
              ? "Original and changed behavior"
              : "Examples and protected behavior",
          }
        : {}),
    };
  }
  async persistence(
    job: Job,
    input: string,
    signal: AbortSignal,
    database: string,
    driver: string,
  ) {
    if (
      !/^career-pg-[0-9a-f-]{36}$/.test(database) ||
      !["hibernate", "spring"].includes(job.runtime)
    )
      throw Error("Unknown persistence sandbox");
    return this.one(job, input, signal, { database, driver });
  }
  private async one(
    job: Job,
    input: string,
    signal: AbortSignal,
    orm?: { database: string; driver: string },
  ): Promise<Result> {
    const id = "career-java-" + randomUUID(),
      junit = job.id === "jupiter";
    const files = {
      ...job.source.files,
      ...(job.id === "testkit"
        ? {
            "BudgetCheck.java": budgetFixture(job.mode === "custom" ? "baseline" : input),
            "Judge.java": junitDriver
              .replace("class CheckSuite", "class Judge")
              .replace("BudgetTest.class", "Main.class")
              .replace(
                "if(result.getTestsSucceededCount()==0||result.getTotalFailureCount()>0)System.exit(7);",
                'System.out.print(result.getTotalFailureCount()>0?"fail":result.getTestsSucceededCount()>0?"pass":"empty");',
              ),
          }
        : { "Judge.java": orm?.driver ?? spec(job.id).driver }),
      ...(junit ? { "CheckSuite.java": junitDriver } : {}),
    };
    const data =
      Object.entries(files)
        .map(([name, body]) => name + "\n" + encode(body) + "\n")
        .join("") +
      "\n" +
      encode(input) +
      "\n";
    const spring = job.runtime === "spring" && !!orm;
    const isolation = orm
      ? limits.map((arg) =>
          arg === "--network=none"
            ? "--network=container:" + orm.database
            : spring
              ? arg
                  .replace("320m", "512m")
                  .replace("nofile=128:128", "nofile=384:384")
                  .replace("--pids-limit=64", "--pids-limit=96")
              : arg,
        )
      : limits;
    const seed = job.id.slice(4);
    const group = security.includes(seed)
      ? "security"
      : streams.includes(seed)
        ? "stream"
        : monitoring.includes(seed)
          ? "metrics"
          : "";
    const program = spring
      ? script
          .replace(
            "export CLASSPATH",
            "printf '%s\\n' 'spring.jpa.open-in-view=false' 'spring.main.banner-mode=off' 'server.tomcat.threads.max=6' > application.properties\nmkdir -p mockito-extensions\necho mock-maker-subclass > mockito-extensions/org.mockito.plugins.MockMaker\nexport CLASSPATH",
          )
          .replace(
            "CLASSPATH=.:/opt/test/*",
            "CLASSPATH=.:/opt/test/*:/opt/boot/*" +
              (group ? ":/opt/advanced/" + group + "/*" : "") +
              (["jwt", "handoff",...checkoutSeeds].includes(seed)
                ? ":/opt/advanced/broker/nimbus-jose-jwt-9.37.4.jar"+(checkoutSeeds.includes(seed)?":/opt/advanced/security/*:/opt/advanced/stream/*":"")
                : ""),
          )
          .replace("-Xmx128m", "-Xmx256m -XX:TieredStopAtLevel=1")
          .replace("6 javac -proc:none", "7 javac -parameters -proc:none")
          .replace(
            "4 java -ea",
            job.mode === "custom"
              ? "19 java -javaagent:/opt/boot/mockito-core-5.17.0.jar -ea"
              : "19 java -ea",
          )
      : orm
        ? script
            .replace("CLASSPATH=.:/opt/test/*", "CLASSPATH=.:/opt/test/*:/opt/orm/*")
            .replace("4 java -ea", "9 java -ea")
        : script;
    const child = spawn(
      "docker",
      [
        "run",
        ...isolation,
        "--name",
        id,
        "--label=careeros.java=ephemeral",
        "--entrypoint=/usr/bin/timeout",
        this.image,
        "-k",
        "1",
        spring ? "27" : orm ? "18" : "14",
        "/bin/bash",
        "-c",
        program,
        "sandbox",
        job.mode,
        junit ? "junit" : "plain",
      ],
      { stdio: "pipe" },
    );
    if(spring&&process.env.NODE_ENV==="test") (await import("node:diagnostics_channel")).channel("careeros.test.exercise").publish({name:id,phase:"spring"})
    let reason: Result["status"] | undefined;
    const stop = (why: Result["status"]) => {
      if (!reason) {
        reason = why;
        child.kill("SIGKILL");
      }
    };
    const cancel = () => stop("cancelled");
    signal.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(() => stop("timeout"), spring ? 29000 : orm ? 21000 : 17000);
    let stdout = "",
      stderr = "",
      bytes = 0;
    for (const stream of [child.stdout, child.stderr])
      stream.on("data", (data: Buffer) => {
        bytes += data.length;
        if (bytes > (spring ? 32768 : 16384)) {
          stop("output");
          return;
        }
        if (stream === child.stdout) stdout += data.toString();
        else stderr += data.toString();
      });
    child.stdin.on("error", () => {});
    child.stdin.end(data);
    try {
      const code = await new Promise<number | null>((resolve) => {
        child.once("error", () => resolve(null));
        child.once("close", resolve);
      });
      const status = reason ?? classify(code, stderr);
      if (spring && reason === "cancelled") {
        const log = (stdout + "\n" + stderr)
          .replace(/^Picked up JAVA_TOOL_OPTIONS:.*$/gm, "")
          .trim();
        return { status, stderr: log.slice(-2400) };
      }
      if (reason || status === "infrastructure") return { status };
      if (stdout.length > 4096) return { status: "output" };
      return {
        status,
        stdout,
        stderr: stderr
          .replace(/^Picked up JAVA_TOOL_OPTIONS:.*$/gm, "")
          .trim()
          .slice(0, 4096),
      };
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      if (reason || child.exitCode === null) await command("rm", "-f", id).catch(() => {});
    }
  }
}
