import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { challengePacks } from "../src/api/dsaChallenge/content.js";
import { pilotOccurrences } from "../src/api/dsaPilot.js";

const validateOnly = process.argv.includes("--check");
const directory = validateOnly ? "" : mkdtempSync(join(tmpdir(), "dsa-reference-"));
let checked = 0;
try {
  assert.equal(new Set(challengePacks.map(({ ref }) => ref)).size, challengePacks.length);
  for (const pack of challengePacks) {
    assert.ok(pilotOccurrences.some(({ key }) => key === pack.anchor));
    assert.match(pack.ref, /^[a-z-]+@\d+$/);
    assert.equal(pack.blind.prompts.length, 3);
    assert.equal(new Set(pack.blind.prompts).size, 3);
    const fixtures = [...pack.transfer.samples, ...pack.transfer.edgeCases];
    assert.equal(new Set(fixtures.map(({ input }) => input)).size, fixtures.length);
    for (const question of [pack.blind, pack.transfer]) {
      assert.equal(new Set(question.choices.map(({ id }) => id)).size, question.choices.length);
      assert.equal(question.choices.filter(({ id }) => id === question.expected).length, 1);
      assert.ok(question.explanation && question.hint);
    }
    if (validateOnly) continue;
    const file = join(directory, "reference.cpp");
    const executable = join(directory, "reference");
    writeFileSync(file, pack.transfer.source);
    const compiled = spawnSync(process.env.CXX || "c++", ["-std=c++17", "-Wall", "-Wextra", "-Werror", file, "-o", executable],
      { encoding: "utf8", timeout: 20_000 });
    if (compiled.error) throw compiled.error;
    assert.equal(compiled.status, 0, compiled.stderr);
    for (const { input, output } of fixtures) {
      const run = spawnSync(executable, { input: input + "\n", encoding: "utf8", timeout: 2_000 });
      if (run.error) throw run.error;
      assert.equal(run.status, 0, run.stderr);
      assert.equal(run.stdout.trimEnd(), output, pack.ref + "\n" + input);
      checked++;
    }
  }
  console.log(validateOnly ? challengePacks.length + " DSA challenge packs structurally validated." :
    checked + " C++17 sample and boundary fixtures passed across " + challengePacks.length + " reference programs.");
} finally {
  if (directory) rmSync(directory, { recursive: true, force: true });
}
