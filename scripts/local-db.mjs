// Personal, loopback-only replica. Run in the owner's terminal and stop with Ctrl+C.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, stat, readdir, writeFile, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import mongoose from "mongoose";

const port = Number(process.env.CAREEROS_LOCAL_DB_PORT || 27019);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Choose a local port from 1024 to 65535.");
const address = "127.0.0.1:" + port;
const directory = resolve(process.env.CAREEROS_LOCAL_DB_DIR || join(homedir(), "Library", "Application Support", "CareerOS", "MongoDB"));
await mkdir(directory, { recursive: true, mode: 0o700 });
const info = await stat(directory);
if (!info.isDirectory() || (info.mode & 0o077)) throw new Error("Choose a private data directory accessible only to your user.");
const marker = join(directory, ".careeros-local-replica");
const entries = await readdir(directory);
if (!entries.length) await writeFile(marker, "careeros-local/1/" + port, {flag:"wx", mode:0o600});
else if (!entries.includes(".careeros-local-replica") || await readFile(marker,"utf8") !== "careeros-local/1/" + port)
  throw new Error("This is not the CareerOS directory for this port. Choose an empty private directory or the original port.");
const probe = createServer();
await new Promise((ok, fail) => probe.once("error", fail).listen(port, "127.0.0.1", ok));
await new Promise((ok, fail) => probe.close(e => e ? fail(e) : ok()));
const name = "careeros-local";
const db = spawn(process.env.MONGOD_BINARY || "mongod", ["--dbpath", directory, "--bind_ip", "127.0.0.1", "--port", String(port), "--replSet", name, "--logpath", join(directory,"mongod.log"), "--logappend"], {stdio:"inherit"});
const stopped = once(db,"exit");
stopped.catch(() => {}); // Spawn errors are handled below as well.
const stop = () => { if (db.exitCode === null && !db.killed) db.kill("SIGTERM"); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
let ready = false;
try {
  for (let i = 0; i < 100 && db.exitCode === null && !db.killed; i++) {
    if (!db.pid) throw new Error("Install mongod or set MONGOD_BINARY to its absolute path.");
    const client = new mongoose.mongo.MongoClient("mongodb://" + address + "/?directConnection=true", { serverSelectionTimeoutMS:400 });
    try {
      await client.connect();
      if (db.exitCode !== null || db.killed) break;
      const admin = client.db("admin");
      const hello = await admin.command({hello:1});
      if (hello.setName && hello.setName !== name) throw new Error("This port belongs to a different replica set.");
      if (hello.setName === name && hello.isWritablePrimary) { ready = true; break; }
      if (hello.isreplicaset && !hello.setName) {
        await admin.command({replSetInitiate:{_id:name, members:[{_id:0,host:address}]}});
      }
    } catch (err) {
      if (!(err instanceof mongoose.mongo.MongoServerSelectionError) && err.code !== 23 && err.code !== 109) throw err;
    } finally { await client.close(); }
    await delay(200);
  }
  if (!ready) throw new Error("Replica did not become ready. Check the private mongod.log and the configured port.");
  console.log("Local database ready: mongodb://" + address + "/careeros?replicaSet=" + name);
  console.log("Leave this terminal running. Ctrl+C shuts down this MongoDB process cleanly.");
  const [code] = await stopped;
  process.exitCode = code ?? 1;
} catch (err) {
  stop();
  if (db.pid) await stopped.catch(() => {});
  console.error(err.message);
  process.exitCode = 1;
}
