import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { javaCollections, javaExamples } from "../src/api/learning/javaCollections.js";

import { equalityExamples, hashExperiment, hashExperimentExamples } from "../src/api/learning/javaEquality.js";

import { employeeComparator, employees, javaComparator, orderingExamples, playgroundCases } from "../src/api/learning/javaOrdering.js";

import { viewsExamples, copyPlaygroundExamples } from "../src/api/learning/javaViews.js";
import { iterationExamples, iterationPlaygroundExamples } from "../src/api/learning/javaIteration.js";

import { streamExamples, pipelinePlaygroundExamples } from "../src/api/learning/javaStreams.js";
import { collectorExamples, reportPlaygroundExamples } from "../src/api/learning/javaCollectors.js";

import { parallelExamples, reductionMatrixExample, reductionCases } from "../src/api/learning/javaParallel.js";
import { customCollectorExamples, lifecycleMatrixExample, lifecycleCases } from "../src/api/learning/javaCustomCollectors.js";
import { costMatrixExample, internalsConfigurationCount, internalsExamples, storageMatrixExample } from "../src/api/learning/javaInternals.js";
import { concurrentExamples, handoffConfigurationCount, handoffMatrixExamples } from "../src/api/learning/javaConcurrentCollections.js";
import { dispatchReportExamples, questionBank } from "../src/api/interview/javaCollections.js";
import { genericsExamples, predictionFor, predictionLabels } from "../src/api/learning/javaGenerics.js";

const cases = playgroundCases();
const playground = {
  className: "VerifyEmployeeOrder",
  source: `import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

class VerifyEmployeeOrder {
    record Employee(String id, String name, String team, int score) {}
    static final List<Employee> INPUT = List.of(
        ${employees.map((row) => `new Employee("${row.id}", "${row.name}", ${JSON.stringify(row.team)}, ${row.score})`).join(",\n        ")});

    static void check(Comparator<Employee> compare) {
        for (var a : INPUT) for (var b : INPUT) for (var c : INPUT) {
            int ab = Integer.signum(compare.compare(a, b));
            int bc = Integer.signum(compare.compare(b, c));
            int ac = Integer.signum(compare.compare(a, c));
            if (ab != -Integer.signum(compare.compare(b, a)) ||
                (ab > 0 && bc > 0 && ac <= 0) || (ab == 0 && ac != bc)) {
                throw new AssertionError("Comparator contract");
            }
        }
        var sorted = new ArrayList<>(INPUT);
        sorted.sort(compare);
        System.out.println(String.join(" ", sorted.stream().map(Employee::id).toList()));
    }

    public static void main(String[] args) {
        ${cases.map((rules) => `check(${javaComparator(rules)});`).join("\n        ")}
    }
}
`,
  output: cases.map((rules) => [...employees].sort(employeeComparator(rules)).map(({ id }) => id).join(" ")).join("\n"),
};
const examples: { className: string; source: string; output: string; vmArgs?: readonly string[] }[] = [
  ...javaExamples, ...equalityExamples, ...orderingExamples, playground,
  ...viewsExamples, ...copyPlaygroundExamples, ...iterationExamples, ...iterationPlaygroundExamples,
  ...streamExamples, ...pipelinePlaygroundExamples, ...collectorExamples, ...reportPlaygroundExamples,
  ...parallelExamples, reductionMatrixExample, ...customCollectorExamples, lifecycleMatrixExample,
  ...internalsExamples, storageMatrixExample, costMatrixExample, ...concurrentExamples, ...handoffMatrixExamples, ...dispatchReportExamples,
];
const bin = (name: string) => process.env.JAVA_HOME ? join(process.env.JAVA_HOME, "bin", name) : name;
const reportedVersion = execFileSync(bin("javac"), ["-version"], { encoding: "utf8" }).trim();
assert.match(reportedVersion, /^javac 21(?:\.|$)/, "Verify the pilot with a JDK 21 runtime");
const directory = mkdtempSync(join(tmpdir(), "dsa-java-examples-"));
try {
  examples.forEach(({ className, source, output, vmArgs = [] }, index) => {
    const file = join(directory, className + ".java");
    writeFileSync(file, source);
    execFileSync(bin("javac"), ["--release", String(javaCollections.javaRelease), "-d", directory, file]);
    assert.equal(execFileSync(bin("java"), [...vmArgs, "-cp", directory, className], { encoding: "utf8", timeout: 30_000 }).trimEnd(), output, className);
    console.log("Verified Java example " + (index + 1) + " · " + className);
  });
  assert.equal(hashExperiment("mutable").output, hashExperimentExamples.mutable.output);
  assert.equal(hashExperiment("stable").output, hashExperimentExamples.stable.output);
  const codeQuestions = questionBank.filter(({ source }) => source);
  for (const question of codeQuestions) {
    const run = examples.find(({ source }) => source === question.source);
    const typeCheck = genericsExamples.find(({ source }) => source === question.source);
    assert.ok(run || typeCheck, "Missing JDK fixture for " + question.title);
    if (question.mode === "output") {
      assert.equal(question.expected, run?.output ?? (typeCheck?.expected.compile === "success" ? typeCheck.expected.output : undefined));
    } else if (typeCheck) {
      assert.equal(question.expected, predictionLabels[predictionFor(typeCheck.expected)]);
    }
  }
  console.log(codeQuestions.length + " capstone code prompts match runnable or diagnostic fixtures");
  console.log(reportedVersion + " · " + examples.length + " fixtures matched, including " + cases.length + " comparator configurations, " + copyPlaygroundExamples.length + " copy configurations and " + iterationPlaygroundExamples.length + " iteration configurations, " + pipelinePlaygroundExamples.length + " pipeline configurations and " + reportPlaygroundExamples.length + " collector configurations, " + reductionCases.length + " reduction plans and " + lifecycleCases.length + " collector lifecycle plans");
  console.log(internalsConfigurationCount + " collection internals configurations and " + handoffConfigurationCount + " controlled handoff configurations matched");
} finally {
  rmSync(directory, { recursive: true, force: true });
}
