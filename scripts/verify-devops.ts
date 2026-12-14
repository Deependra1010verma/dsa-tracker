import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const repo = mkdtempSync(join(tmpdir(), "careeros-devops-"));
const env = { PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null", GIT_TERMINAL_PROMPT: "0" };
const jdk = (name: string) => process.env.JAVA_HOME ? join(process.env.JAVA_HOME, "bin", name) : name;
const digest = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");

function run(command: string, args: string[], expected = 0, extra: NodeJS.ProcessEnv = {}) {
  const result = spawnSync(command, args, { cwd:repo, env:{...env,...extra}, encoding:"utf8", timeout:20000 });
  assert.ifError(result.error);
  assert.equal(result.status,expected,command + " " + args[0] + "\n" + result.stderr);
  return result.stdout.trim();
}
function git(...args: string[]) {
  return run("git",args);
}

try {
  const gitVersion = git("--version");
  git("init","-q","-b","main");
  git("config","user.name","CareerOS Fixture");
  git("config","user.email","fixture@example.invalid");
  git("config","core.hooksPath","/dev/null");
  // Each branch parses alone. Distant edits introduce duplicate lexical declarations.
  const base = "const left = 1;\n" + "// unchanged\n".repeat(12) + "const right = 2;\n";
  for (const name of ["base", "left", "right"]) {
    writeFileSync(join(repo, name + ".mjs"), base.replace(name, "shared"));
    run(process.execPath, ["--check", name + ".mjs"]);
  }
  const merged = git("merge-file", "-p", "left.mjs", "base.mjs", "right.mjs");
  assert.equal(merged.match(/const shared/g)?.length, 2);
  writeFileSync(join(repo, "merged.mjs"), merged);
  run(process.execPath, ["--check", "merged.mjs"], 1);
  git("clean","-f","--","base.mjs","left.mjs","right.mjs","merged.mjs");
  const policy = join(repo,"order-policy.txt");
  const root = dirname(fileURLToPath(import.meta.url));
  copyFileSync(join(root,"devops-verification","OrderCheck.java"),join(repo,"OrderCheck.java"));
  writeFileSync(policy,"max-units=10\n");
  git("add","order-policy.txt","OrderCheck.java");
  git("commit","-qm","Set initial order service source and quantity policy");
  git("switch","-qc","feature");
  writeFileSync(policy,"max-units=12\n");
  git("commit","-qam","Raise pilot quantity");
  git("switch","-q","main");
  writeFileSync(policy,"max-units=8\n");
  git("commit","-qam","Reduce order load");
  run("git",["merge","--no-edit","feature"],1);
  assert.equal(git("status","--porcelain"),"UU order-policy.txt");
  assert.match(readFileSync(policy,"utf8"),/<<<<<<< HEAD[\s\S]*max-units=8[\s\S]*=======[\s\S]*max-units=12[\s\S]*>>>>>>> feature/);
  writeFileSync(policy,"max-units=9\n");
  git("add","order-policy.txt");
  git("commit","-qm","Resolve with reviewed capacity");
  assert.equal(git("rev-list","--parents","-n","1","HEAD").split(" ").length,3);
  assert.equal(git("status","--porcelain"),"");
  assert.equal(git("remote","-v"),"");

  assert.equal(git("show","HEAD:OrderCheck.java"),readFileSync(join(repo,"OrderCheck.java"),"utf8").trim());
  const limit = git("show","HEAD:order-policy.txt").split("=")[1];
  writeFileSync(join(repo,"Broken.java"),'class Broken { int count = "invalid"; }');
  const compiler = run(jdk("javac"),["-version"]);
  assert.match(compiler,/^javac 21(?:\.|$)/);
  mkdirSync(join(repo,"classes"));
  run(jdk("javac"),["--release","21","-d","classes","Broken.java"],1);
  assert.throws(() => readFileSync(join(repo,"classes","Broken.class")));
  run(jdk("javac"),["--release","21","-d","classes","OrderCheck.java"]);
  const revision = git("rev-parse","--short=12","HEAD");
  const jar = "orders-" + revision + ".jar";
  run(jdk("jar"),["--create","--file",jar,"--date=2025-01-01T00:00:00Z","-C","classes","."]);
  run(jdk("jar"),["--create","--file","rebuild.jar","--date=2025-01-01T00:00:00Z","-C","classes","."]);
  assert.equal(digest(join(repo,jar)),digest(join(repo,"rebuild.jar")));
  copyFileSync(join(repo,jar),join(repo,"promoted.jar"));
  assert.equal(digest(join(repo,jar)),digest(join(repo,"promoted.jar")));
  assert.equal(run(jdk("java"),["-cp",jar,"OrderCheck","9"],0,{ORDER_MAX_UNITS:limit}),"ORDER_ACCEPTED");
  assert.equal(run(jdk("java"),["-cp","promoted.jar","OrderCheck","10"],0,{ORDER_MAX_UNITS:limit}),"ORDER_REFUSED");
  assert.equal(run(jdk("java"),["-cp","promoted.jar","OrderCheck","0"],0,{ORDER_MAX_UNITS:limit}),"ORDER_REFUSED");
  run(jdk("java"),["-cp",jar,"OrderCheck","1"],2);
  run(jdk("java"),["-cp",jar,"OrderCheck","1"],2,{ORDER_MAX_UNITS:"fixture-not-a-limit"});

  const recovery = join(repo,"restored-policy.txt");
  copyFileSync(policy,recovery);
  writeFileSync(policy,"simulated-damage\n");
  assert.notEqual(digest(policy), digest(recovery));
  copyFileSync(recovery,policy);
  assert.equal(readFileSync(policy,"utf8"),"max-units=9\n");
  console.log(gitVersion + " · " + compiler + " · " + process.platform + " " + process.arch);
  console.log("Verified a clean text merge with invalid syntax, actual branch conflict and resolution, one compiler failure and success, SHA-256-matched JAR rebuild/promotion, five isolated runtime configuration cases, and one disposable file restore.");
} finally {
  rmSync(repo,{recursive:true,force:true});
}
