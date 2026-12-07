import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { JavaTypeFixture } from "../src/api/learning/javaGenerics.js";

const bin = (name: string) => process.env.JAVA_HOME ? join(process.env.JAVA_HOME, "bin", name) : name;
function run(name: string, args: string[]) {
  const result = spawnSync(bin(name), args, { encoding: "utf8", timeout: 30_000 });
  if (result.error) throw result.error;
  return result;
}
export function verifyJavaTypeFixtures(fixtures: readonly JavaTypeFixture[]) {
  const version = run("javac", ["-version"]).stdout.trim();
  assert.match(version, /^javac 21(?:\.|$)/);
  const directory = mkdtempSync(join(tmpdir(), "dsa-java-fixtures-"));
  try {
    for (const { className, source, expected, bytecode } of fixtures) {
      const file = join(directory, className + ".java");
      writeFileSync(file, source);
      const compiled = run("javac", ["--release", "21", "-XDrawDiagnostics", "-Xlint:rawtypes,unchecked", "-d", directory, file]);
      const message = className + "\n" + source + "\n" + compiled.stderr;
      if (expected.compile === "error") {
        assert.equal(compiled.status, 1, message);
        const diagnostics = [...compiled.stderr.matchAll(/compiler\.err\.[\w.]+/g)].map(([code]) => code);
        // javac uses the plural form when listing several inapplicable overloads.
        const candidates = expected.diagnostic === "compiler.err.cant.apply.symbol"
          ? [expected.diagnostic, "compiler.err.cant.apply.symbols"] : [expected.diagnostic];
        assert.ok(candidates.some((code) => diagnostics.includes(code)), message);
      } else {
        assert.equal(compiled.status, 0, message);
        const warnings = [...compiled.stderr.matchAll(/compiler\.warn\.[\w.]+/g)].map(([warning]) => warning);
        assert.deepEqual(warnings.sort(), [...expected.warnings].sort(), message);
        if (bytecode) {
          const disassembly = run("javap", ["-p", "-c", "-classpath", directory, bytecode.className]);
          assert.equal(disassembly.status, 0, disassembly.stderr);
          const lines = disassembly.stdout.split(/\r?\n/).map((line) => line.trim());
          const start = lines.indexOf(bytecode.method);
          assert.ok(start >= 0 && lines[start + 1] === "Code:", message);
          const instructions: string[] = [];
          for (const line of lines.slice(start + 2)) {
            const match = /^\d+:\s+(\S+)/.exec(line);
            if (!match) break;
            instructions.push(match[1]);
          }
          assert.deepEqual(instructions, bytecode.instructions, message);
        }
        const executed = run("java", ["-cp", directory, className]);
        assert.equal(executed.stdout.trimEnd(), expected.output, message);
        if (expected.exception) {
          assert.equal(executed.status, 1, executed.stderr || message);
          assert.ok(executed.stderr.includes(expected.exception), executed.stderr || message);
        } else {
          assert.equal(executed.status, 0, executed.stderr || message);
          assert.equal(executed.stderr, "", message);
        }
      }
    }
    return version;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
