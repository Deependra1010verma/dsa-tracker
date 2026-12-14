// Operator-only reproduction. No learner inputs or production dependencies.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const dir = mkdtempSync(join(tmpdir(), "desk-release-"));
const run = (tool: string, ...args: string[]) =>
  execFileSync(tool, args, {
    cwd: dir,
    encoding: "utf8",
    timeout: 15000,
  }).trim();
const base = `class Term {
  static boolean supportsHours(){return false;}

  record Row(Integer days, Integer hours){}
  static int legacy(Row row){return row.days()*24;}
  static int current(Row row){return row.hours()==null?legacy(row):row.hours();}

  static Row issue(int h){
    if(h%24!=0)throw new IllegalArgumentException();
    return new Row(h/24,null);
  }
  public static void main(String[] args){
    for(int h:new int[]{24,36,48}){
      Row row;
      try {row=issue(h);}catch(IllegalArgumentException e){
        if(h!=36)throw e;
        System.out.println("gated"); continue;
      }
      if(current(row)!=h)throw new AssertionError();
      System.out.println(row.days()==null?"unsafe":legacy(row));
    }
  }
}`;
const a = base.replace("return false", "return true");
const b = base.replace(
  "if(h%24",
  "if(supportsHours())return new Row(null,h);\n    if(h%24",
);
const check = (src: string) => {
  writeFileSync(join(dir, "Term.java"), src);
  run("javac", "--release", "21", "Term.java");
  return run("java", "Term").split(/\s+/);
};
try {
  const safe = ["24", "gated", "48"];
  for (const [name, src] of Object.entries({ a, b, base })) {
    writeFileSync(join(dir, name), src);
    assert.deepEqual(check(src), safe);
  }
  const merged = run("git", "merge-file", "-p", "a", "base", "b");
  assert.deepEqual(check(merged), ["unsafe", "unsafe", "unsafe"]);
  const fixed = merged.replace(
    "if(supportsHours())return new Row(null,h);",
    "if(supportsHours() && h%24==0)return new Row(h/24,h);",
  );
  assert.deepEqual(check(fixed), safe);
  console.log(
    run("git", "--version"),
    run("javac", "-version"),
    "A and B safe separately. Clean merge compiled, all three inserts unsafe. Bridge preserved 24/48 and gated 36.",
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
