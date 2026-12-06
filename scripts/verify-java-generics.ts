import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { genericsExamples, predictionFor, typePlaygroundCases, typeScenario } from "../src/api/learning/javaGenerics.js";

const bin = (name: string) => process.env.JAVA_HOME ? join(process.env.JAVA_HOME, "bin", name) : name;
const run = (name: string, args: string[]) => {
  const result = spawnSync(bin(name), args, { encoding: "utf8" });
  if (result.error) throw result.error;
  return result;
};
const version = run("javac", ["-version"]).stdout.trim();
assert.match(version, /^javac 21(?:\.|$)/);
const directory = mkdtempSync(join(tmpdir(), "dsa-java-generics-"));
const cases = typePlaygroundCases();
const fixtures = [...genericsExamples, ...cases.map((scenario, index) => typeScenario(scenario, "TypeCheck" + index))];
const counts: Partial<Record<ReturnType<typeof predictionFor>, number>> = {};
try {
  for (const { className, source, expected } of fixtures) {
    const file = join(directory, className + ".java");
    writeFileSync(file, source);
    const compiled = run("javac", ["--release", "21", "-XDrawDiagnostics", "-Xlint:rawtypes,unchecked", "-d", directory, file]);
    const message = className + "\n" + source + "\n" + compiled.stderr;
    if (expected.compile === "error") {
      assert.equal(compiled.status, 1, message);
      assert.ok(compiled.stderr.includes(expected.diagnostic), message);
    } else {
      assert.equal(compiled.status, 0, message);
      const warnings = [...compiled.stderr.matchAll(/compiler\.warn\.[\w.]+/g)].map(([warning]) => warning);
      assert.deepEqual(warnings.sort(), [...expected.warnings].sort(), message);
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
    const prediction = predictionFor(expected);
    counts[prediction] = (counts[prediction] ?? 0) + 1;
  }
  console.log(version + " · " + genericsExamples.length + " examples and " + cases.length + " playground configurations matched");
  console.log(JSON.stringify(counts));
} finally {
  rmSync(directory, { recursive: true, force: true });
}
