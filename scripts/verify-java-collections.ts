import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { javaCollections, javaExamples } from "../src/api/learning/javaCollections.js";

import { equalityExamples, hashExperiment, hashExperimentExamples } from "../src/api/learning/javaEquality.js";

const examples = [...javaExamples, ...equalityExamples];
const bin = (name: string) => process.env.JAVA_HOME ? join(process.env.JAVA_HOME, "bin", name) : name;
const reportedVersion = execFileSync(bin("javac"), ["-version"], { encoding: "utf8" }).trim();
assert.match(reportedVersion, /^javac 21(?:\.|$)/, "Verify the pilot with a JDK 21 runtime");
const directory = mkdtempSync(join(tmpdir(), "dsa-java-examples-"));
try {
  examples.forEach(({ className, source, output }, index) => {
    const file = join(directory, className + ".java");
    writeFileSync(file, source);
    execFileSync(bin("javac"), ["--release", String(javaCollections.javaRelease), "-d", directory, file]);
    assert.equal(execFileSync(bin("java"), ["-cp", directory, className], { encoding: "utf8" }).trimEnd(), output, className);
    console.log("Verified Java example " + (index + 1) + " · " + className);
  });
  assert.equal(hashExperiment("mutable").output, hashExperimentExamples.mutable.output);
  assert.equal(hashExperiment("stable").output, hashExperimentExamples.stable.output);
  console.log(reportedVersion + " · " + examples.length + " outputs matched");
} finally {
  rmSync(directory, { recursive: true, force: true });
}
