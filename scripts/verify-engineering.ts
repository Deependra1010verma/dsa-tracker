// Local maintainer fixture. No source input, network or learner execution path.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cases } from "../src/api/engineering/cases.js";
const dir = mkdtempSync(join(tmpdir(), "renewal-"));
function run(bin: string, ...args: string[]) {
  return execFileSync(bin, args, {
    cwd: dir,
    encoding: "utf8",
    timeout: 15000,
  }).trim();
}
const source = `class Renewal {
 static int normalize(int days) {return days;}
 static int multiplier() {return 24;}

 static int hours(int days) {
   if (days < 1) throw new IllegalArgumentException();
   return normalize(days) * multiplier();
 }
 public static void main(String[] args) {
   try {hours(0);throw new AssertionError();} catch (IllegalArgumentException expected) {}
   try {hours(-1);throw new AssertionError();} catch (IllegalArgumentException expected) {}
   System.out.println(hours(1)+" "+hours(2));
 }
}`;
function execute(text: string) {
  writeFileSync(join(dir, "Renewal.java"), text);
  run("javac", "--release", "21", "Renewal.java");
  return run("java", "-cp", dir, "Renewal").split(" ").map(Number);
}
try {
  const a = source
    .replace("return days;", "return days * 24;")
    .replace("return 24;", "return 1;");
  const b = source.replace("* multiplier()", "* 24");
  for (const [name, text] of Object.entries({
    base: source,
    left: a,
    right: b,
  })) {
    writeFileSync(join(dir, name), text);
    assert.deepEqual(execute(text), [24, 48]);
  }
  const merged = run("git", "merge-file", "-p", "left", "base", "right");
  const broken = execute(merged);
  assert.deepEqual(broken, [576, 1152]);
  const fix = execute(
    merged.replace("normalize(days) * 24", "normalize(days)"),
  );
  assert.deepEqual(fix, [24, 48]);
  assert.deepEqual(cases.merge.initial.expected, [broken[0], fix[1]]);
  console.log(
    run("git", "--version"),
    run("javac", "-version"),
    "separate branches 24/48, clean integrated output 576/1152, repaired 24/48. Invalid days rejected.",
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
