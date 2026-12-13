import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import mongoose from "mongoose";
import { checkExistingWorkspace } from "../src/api/localWorkspace";

test("named Atlas SRV bindings keep the database and authentication options through the read-only preflight", async (t) => {
  // Exercise the actual driver URI parser, with command responses supplied locally before DNS or I/O.
  let reads = 0;
  t.mock.method(mongoose.mongo.Db.prototype, "command", async function (this: mongoose.mongo.Db, command: object) {
    assert.equal(this.databaseName, "owner_fixture");
    assert.deepEqual(command, { hello: 1 });
    assert.equal(this.client.options.credentials?.source, "admin");
    assert.equal(this.client.options.credentials?.password, "encoded@value");
    return { msg: "isdbgrid" };
  });
  t.mock.method(mongoose.mongo.Collection.prototype, "findOne", async function (this: mongoose.mongo.Collection, query: object, options: object) {
    assert.equal(this.namespace, "owner_fixture.topics");
    assert.deepEqual(query, { slug: { $in: ["foundation"] } });
    assert.deepEqual(options, { projection: { _id: 1 } });
    reads++;
    return { _id: new mongoose.Types.ObjectId() };
  });
  await checkExistingWorkspace("mongodb+srv://fixture:encoded%40value@cluster.example.invalid/owner_fixture?authSource=admin&retryWrites=true", ["foundation"]);
  assert.equal(reads, 1);
});

test("ambiguous userinfo and SRV failures identify the failing operation without exposing the binding", async (t) => {
  const secret = "fixture-private@" + randomUUID();
  const handler = t.mock.method(mongoose.mongo.Db.prototype, "command", async () => {
    throw Object.assign(new Error("private SRV target " + secret), { syscall: "querySrv", code: "ENOTFOUND" });
  });
  await assert.rejects(checkExistingWorkspace("mongodb+srv://fixture:" + secret + "@cluster.example.invalid/owner_fixture", ["foundation"]),
    /multiple unescaped @ separators.*%40/);
  assert.equal(handler.mock.callCount(), 0);
  await assert.rejects(checkExistingWorkspace("mongodb+srv://fixture:" + encodeURIComponent(secret) + "@cluster.example.invalid/owner_fixture", ["foundation"]),
    (error: Error) => {
      assert.match(error.message, /hello .*querySrv, ENOTFOUND/);
      assert.ok(!error.message.includes(secret));
      return true;
    });
});

test("a curriculum read failure is diagnosed separately from topology discovery", async (t) => {
  t.mock.method(mongoose.mongo.Db.prototype, "command", async () => ({ setName: "fixture" }));
  t.mock.method(mongoose.mongo.Collection.prototype, "findOne", async () => {
    throw Object.assign(new Error("private authorization failure"), { name: "MongoServerError", code: 13 });
  });
  await assert.rejects(checkExistingWorkspace("mongodb://127.0.0.1:1/owner_fixture", ["foundation"]),
    (error: Error) => {
      assert.match(error.message, /topics\.findOne .*MongoServerError, 13.*read permissions/);
      assert.doesNotMatch(error.message, /private authorization failure/);
      return true;
    });
});

test("the regression entry point clears private database and authentication settings before configuration loads", () => {
  const keys = ["MONGODB_URI", "PREVIEW_MONGODB_URI", "DSA_BACKUP_MONGODB_URI", "DSA_BACKUP_DATABASE",
    "USERNAME", "LOGIN_USERNAME", "PASSWORD", "LOGIN_PASSWORD", "JWT_SECRET", "SESSION_SECRET",
    "VERCEL", "VERCEL_ENV", "VERCEL_TARGET_ENV", "RAILWAY_ENVIRONMENT", "DSA_DEMO", "DSA_RESTORE_EMPTY"];
  const inspect = `console.log(JSON.stringify([
    process.env.NODE_ENV, process.env.DOTENV_CONFIG_PATH, process.env.DSA_TEST_MONGO_PORT,
    Object.values(process.env).includes("unusable-fixture")
  ]))`;
  const run = spawnSync(process.execPath, ["--import", "./tests/fixtures/test-environment.mjs", "-e", inspect], {
    env: { ...Object.fromEntries(keys.map(key => [key, "unusable-fixture"])), NODE_ENV: "production",
      DOTENV_CONFIG_PATH: ".env.workspace.local", DSA_TEST_MONGO_PORT: "29099" }, encoding: "utf8",
  });
  assert.equal(run.status, 0);
  assert.deepEqual(JSON.parse(run.stdout), ["test", "/dev/null", "29099", false]);
});

function launch(settings: Record<string, string>, args = ["scripts/dev.mjs", "--workspace"]) {
  const child = spawn(process.execPath, args, {
    env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "development",
      DOTENV_CONFIG_PATH: "/dev/null", PORT: "0", NO_COLOR: "1", ...settings },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  let ready: (url: string) => void;
  const web = new Promise<string>(resolve => { ready = resolve; });
  const collect = (chunk: Buffer) => {
    output += chunk.toString();
    const address = output.match(/Local:\s+(http:\/\/localhost:\d+)\//);
    if (address) ready(address[1]);
  };
  child.stdout.on("data", collect);
  child.stderr.on("data", collect);
  const done = once(child, "close");
  const timeout = setTimeout(() => child.kill("SIGTERM"), 35_000);
  void done.then(() => clearTimeout(timeout));
  return {
    done, output: () => output, stop: () => child.kill("SIGTERM"),
    url: () => Promise.race([web, done.then(() => { throw new Error("Fixture launcher stopped before the web listener was ready."); })]),
  };
}

test("private startup explains missing configuration, refuses a partial login and redacts invalid bindings", async () => {
  const secret = randomUUID();
  const cases = [
    { env: {}, message: /MONGODB_URI, USERNAME or LOGIN_USERNAME, PASSWORD or LOGIN_PASSWORD/ },
    { env: { USERNAME: "fixture", PASSWORD: secret }, message: /requires MONGODB_URI/ },
    { env: { MONGODB_URI: "mongodb+srv://localhost" }, message: /USERNAME or LOGIN_USERNAME, PASSWORD or LOGIN_PASSWORD/ },
    { env: { MONGODB_URI: "mongodb+srv://user:" + secret + "@localhost/?retryWrites=true", USERNAME: "fixture", PASSWORD: secret }, message: /database name in the path/ },
    { env: { MONGODB_URI: "mongodb://127.0.0.1:1/fixture", USERNAME: "fixture", PASSWORD: secret }, message: /Cannot read the selected workspace/ },
  ];
  const directory = await mkdtemp(join(tmpdir(), "careeros-config-"));
  try {
    const file = join(directory, ".env.workspace");
    const staleShell = { USERNAME: "other-fixture", PASSWORD: secret, MONGODB_URI: "mongodb://127.0.0.1:1/other_fixture" };
    const unreadable = launch({ ...staleShell, DOTENV_CONFIG_PATH: file });
    assert.equal((await unreadable.done)[0], 1);
    assert.match(unreadable.output(), /Cannot read DOTENV_CONFIG_PATH/);
    assert.ok(!unreadable.output().includes(secret));
    for (const { env, message } of cases) {
      await writeFile(file, Object.entries(env).map(([key, value]) => key + "=" + value).join("\n"), { mode: 0o600 });
      const app = launch({ ...staleShell, DOTENV_CONFIG_PATH: file });
      assert.equal((await app.done)[0], 1);
      assert.match(app.output(), message);
      assert.doesNotMatch(app.output(), /API running on port|Local:\s+http/);
      assert.ok(!app.output().includes(secret));
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
  const api = launch({ LOGIN_USERNAME: "fixture", LOGIN_PASSWORD: secret }, ["--import", "tsx", "src/api/index.ts"]);
  assert.equal((await api.done)[0], 1);
  assert.match(api.output(), /requires MONGODB_URI/);
});

const port = process.env.DSA_TEST_MONGO_PORT;
if (port && (!/^\d{1,5}$/.test(port) || +port < 1 || +port > 65535)) throw new Error("Expected a disposable loopback port");

test("existing-workspace launcher refuses empty storage and reopens the same legacy records through a private dotenv", { skip: !port }, async () => {
  const uri = "mongodb://127.0.0.1:" + port + "/qa_" + randomUUID().replaceAll("-", "");
  const client = new mongoose.mongo.MongoClient(uri);
  const db = client.db();
  const directory = await mkdtemp(join(tmpdir(), "careeros-existing-"));
  const file = join(directory, ".env.workspace");
  const password = randomUUID();
  const env = { DOTENV_CONFIG_PATH: file, USERNAME: "stale-shell-fixture", PASSWORD: randomUUID(),
    MONGODB_URI: "mongodb://127.0.0.1:1/wrong_fixture" };
  await writeFile(file, "MONGODB_URI=" + uri + "\nLOGIN_USERNAME=legacy-fixture\nLOGIN_PASSWORD=" + password + "\n", { mode: 0o600 });
  try {
    const empty = launch(env);
    assert.equal((await empty.done)[0], 1);
    assert.match(empty.output(), /No recognized CareerOS curriculum/);
    assert.deepEqual(await db.listCollections().toArray(), []);
    const topic = { _id: new mongoose.Types.ObjectId(), slug: "foundation", name: "Original foundation" };
    const when = new Date("2022-11-03T10:20:00Z");
    const problem = { _id: new mongoose.Types.ObjectId(), topic: topic._id, title: "Palindrome Number", status: "solved",
      shortNote: "Original approach", codeSnippet: "return n;", nextRevisionAt: when, revisionCount: 3, updatedAt: when };
    await db.collection("topics").insertOne(topic);
    await db.collection("problems").insertOne(problem);
    let cookie = "";
    for (let pass = 0; pass < 2; pass++) {
      const app = launch(env);
      try {
        const base = (await app.url()) + "/api";
        const health = await fetch(base + "/health");
        assert.equal(health.status, 200);
        assert.equal((await health.json()).storageMode, "mongo");
        assert.equal((await fetch(base + "/auth/demo", { method: "POST" })).status, 404);
        if (!cookie) {
          const login = await fetch(base + "/auth/login", { method: "POST", headers: { "content-type": "application/json" },
            body: JSON.stringify({ username: "legacy-fixture", password }) });
          assert.equal(login.status, 200);
          cookie = login.headers.get("set-cookie")!.split(";")[0];
        }
        assert.equal((await fetch(base + "/auth/check", { headers: { cookie } })).status, 200);
        const loaded = await fetch(base + "/problems/" + problem._id, { headers: { cookie } });
        assert.equal(loaded.status, 200);
        assert.equal((await loaded.json()).problem.shortNote, problem.shortNote);
        assert.deepEqual(await db.collection("topics").findOne({ _id: topic._id }), topic);
        assert.deepEqual(await db.collection("problems").findOne({ _id: problem._id }), problem);
        assert.ok(!app.output().includes(uri) && !app.output().includes(password));
      } finally {
        app.stop();
        await app.done;
      }
    }
  } finally {
    await client.close();
    await rm(directory, { recursive: true, force: true });
  }
});
