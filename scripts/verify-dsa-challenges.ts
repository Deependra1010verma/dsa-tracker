import {
  allCases,
  allGuides,
  cases,
} from "../src/api/dsaChallenge/mixedFeedback.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { challengePacks } from "../src/api/dsaChallenge/content.js";
import { pilotOccurrences } from "../src/api/dsaPilot.js";

const validateOnly = process.argv.includes("--check");
const directory = validateOnly
  ? ""
  : mkdtempSync(join(tmpdir(), "dsa-reference-"));
let checked = 0;
try {
  assert.equal(
    new Set(challengePacks.map(({ ref }) => ref)).size,
    challengePacks.length,
  );
  for (const pack of challengePacks) {
    assert.ok(pilotOccurrences.some(({ key }) => key === pack.anchor));
    assert.match(pack.ref, /^[a-z-]+@\d+$/);
    assert.equal(pack.blind.prompts.length, 3);
    assert.equal(new Set(pack.blind.prompts).size, 3);
    const fixtures = [...pack.transfer.samples, ...pack.transfer.edgeCases];
    assert.equal(
      new Set(fixtures.map(({ input }) => input)).size,
      fixtures.length,
    );
    for (const question of [pack.blind, pack.transfer]) {
      assert.equal(
        new Set(question.choices.map(({ id }) => id)).size,
        question.choices.length,
      );
      assert.equal(
        question.choices.filter(({ id }) => id === question.expected).length,
        1,
      );
      assert.ok(question.explanation && question.hint);
    }
    if (validateOnly) continue;
    const file = join(directory, "reference.cpp");
    const executable = join(directory, "reference");
    writeFileSync(file, pack.transfer.source);
    const compiled = spawnSync(
      process.env.CXX || "c++",
      ["-std=c++17", "-Wall", "-Wextra", "-Werror", file, "-o", executable],
      { encoding: "utf8", timeout: 20_000 },
    );
    if (compiled.error) throw compiled.error;
    assert.equal(compiled.status, 0, compiled.stderr);
    for (const { input, output } of fixtures) {
      const run = spawnSync(executable, {
        input: input + "\n",
        encoding: "utf8",
        timeout: 2_000,
      });
      if (run.error) throw run.error;
      assert.equal(run.status, 0, run.stderr);
      assert.equal(run.stdout.trimEnd(), output, pack.ref + "\n" + input);
      checked++;
    }
  }
  assert.equal(cases.length, 9);
  assert.equal(new Set(cases.map((q) => q.prompt)).size, 9);
  assert.equal(allCases.length, 69);
  assert.equal(new Set(allCases.map((q) => q.prompt)).size, 69);
  assert.equal(new Set(allGuides.map((g) => g.family)).size, 23);
  for (const q of allCases) {
    assert.ok(
      q.valid.length &&
        q.valid.length < q.choices.length &&
        q.valid.every((i) => q.choices[i]),
    );
    assert.equal(new Set(q.choices).size, 3);
    assert.ok(q.worked && q.complexity && q.repair);
  }
  if (!validateOnly) {
    const mixed = join(directory, "mixed");
    const compiler = spawnSync(
      process.env.CXX || "c++",
      [
        "-std=c++17",
        "-Wall",
        "-Wextra",
        "-Werror",
        "scripts/mixed-cases.cpp",
        "-o",
        mixed,
      ],
      { encoding: "utf8", timeout: 20000 },
    );
    assert.equal(compiler.status, 0, compiler.stderr);
    const checked = spawnSync(mixed, [], { encoding: "utf8", timeout: 5000 });
    assert.equal(checked.status, 0, checked.stderr);
    assert.deepEqual(
      checked.stdout.trim().split("\n"),
      cases.map((q) => q.expected),
    );
    console.log(
      "Nine mixed cases matched independent C++17 outputs and bounded enumeration assertions.",
    );
    const executable = join(directory, "rotation");
    const build = spawnSync(
      process.env.CXX || "c++",
      [
        "-std=c++17",
        "-Wall",
        "-Wextra",
        "-Werror",
        "scripts/rotation-cases.cpp",
        "-o",
        executable,
      ],
      { encoding: "utf8", timeout: 30000 },
    );
    assert.equal(build.status, 0, build.stderr);
    const run = spawnSync(executable, [], { encoding: "utf8", timeout: 5000 });
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(
      run.stdout.trim().split("\n"),
      allCases.slice(9).map((q) => q.expected),
    );
    console.log(
      "60 additional numeric results matched independent author fixtures.",
    );
  } else console.log("All 23 mixed packs structurally checked.");
  console.log(
    validateOnly
      ? challengePacks.length + " DSA challenge packs structurally validated."
      : checked +
          " C++17 sample and boundary fixtures passed across " +
          challengePacks.length +
          " reference programs.",
  );
} finally {
  if (directory) rmSync(directory, { recursive: true, force: true });
}
