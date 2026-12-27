import assert from "node:assert/strict";
import { writeFileSync, readFileSync } from "node:fs";
import {
  pilots,
  corePilots,
  designPilots,
  followUps,
  delayedDesign,
} from "../../dist/api/execution/contract.js";
import { visibleItems, canonical } from "../../dist/api/learning/practiceCatalog.js";
import { classify } from "../../dist/api/dsaChallenge/classification.js";
import { problemSeeds } from "../../dist/api/seed.js";
import { problemSeeds2 } from "../../dist/api/seed2.js";
import { problemSeeds3 } from "../../dist/api/seed3.js";
import { journey } from "../../dist/api/learning/catalog.js";
const supplemental = pilots.filter((p) =>
  ["transfer", "recall", "testkit", "calendar", "dispatch", "rollup"].includes(p[0]),
);
const mainDesign = designPilots.slice(0, -4);
const ready = new Map(
  [...corePilots.filter((p) => !supplemental.includes(p)), ...mainDesign, ...pilots.filter(p=>/^(foundation|java)-/.test(p[0]))].map((p) => [p[2], p[0]]),
);
const pairings = Object.fromEntries(
  designPilots
    .filter((p) => p[2].startsWith("pattern-"))
    .map((p) => [p[2].replace("/write", "/debug"), p[0]]),
);
assert.equal(Object.keys(pairings).length, 23);
const aliases = Object.fromEntries(
  visibleItems.flatMap((x) => (x.aliases ?? []).map((a) => [a, x.id])),
);
const all = new Set(visibleItems.map((x) => x.id));
for (const id of canonical.keys()) assert.ok(all.has(id) || aliases[id]);
const addresses = new Map();
for (const [i, set] of [problemSeeds, problemSeeds2, problemSeeds3].entries()) {
  for (const p of set) {
    const key = classify(p.platformUrl).address;
    assert.ok(key);
    if (!addresses.has(key)) addresses.set(key, []);
    addresses.get(key).push(["set" + (i + 1), p.topicSlug, p.title]);
  }
}
const groups = {
  "execution-ready": [],
  "contract-required": [],
  "protected-tests-required": [],
  diagnostic: [],
  "linked-repair": [],
  subjective: [],
  unsupported: [],
};
for (const x of visibleItems) {
  const group = pairings[x.id]
    ? "linked-repair"
    : /^(java|oop):/.test(x.topic) && ["debugging", "prediction"].includes(x.kind)
      ? "diagnostic"
      : ready.has(x.id)
        ? "execution-ready"
        : ["interview", "theory", "application"].includes(x.kind)
          ? "subjective"
          : !["coding", "debugging"].includes(x.kind)
            ? "unsupported"
            : !/^(java|oop|lld):/.test(x.topic)
              ? "unsupported"
              : x.engine === "lesson" && x.id.includes("/implement-")
                ? "protected-tests-required"
                : "contract-required";
  groups[group].push(x.id);
}
for (const id of addresses.keys())
  groups[ready.has(id) ? "execution-ready" : "contract-required"].push(id);
assert.equal(groups["execution-ready"].length, ready.size);
const coding = visibleItems.filter((x) => /^(java|oop):/.test(x.topic));
const descriptions = {
  coding: "Java 21 behavioral submission",
  debugging: "Existing diagnosis or repair decision, no source submission",
  prediction: "Predict a trace before observing the result",
  interview: "Spoken or written interview reasoning",
  theory: "Explain a concept",
  application: "Scenario decision and rationale",
  engineering: "Protected engineering judgment",
  revision: "Existing retrieval schedule",
  assessment: "Independent knowledge assessment",
};
const items = coding.map((x) => ({
  id: x.id,
  topic: x.topic,
  module: journey.topics.get(x.topic).module,
  kind: x.kind,
  category: ready.has(x.id)
    ? "executable"
    : x.kind === "coding"
      ? "contract-required"
      : ["debugging", "prediction"].includes(x.kind)
        ? "diagnostic"
        : ["assessment", "revision", "engineering"].includes(x.kind)
          ? "unsupported"
          : "subjective",
  reason: descriptions[x.kind],
  adapter: ready.get(x.id),
  extension: supplemental.find((p) => p[2] === x.id)?.[0],
}));
assert.ok(items.every((i) => i.reason && i.category !== "contract-required"));
const modules = [...new Set(items.map((i) => i.module))].map((module) => {
  const rows = items.filter((i) => i.module === module);
  return {
    module,
    questions: rows.length,
    coding: rows.filter((i) => i.adapter).length,
    extensions: rows.filter((i) => i.extension).length,
  };
});
assert.equal(items.length, 797);
assert.equal(new Set(items.map((i) => i.id)).size, items.length);
assert.equal(new Set(pilots.map((p) => p[0])).size, pilots.length);
const counts = Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length]));
const report = {
  edition: 3,
  design: {
    before: 63,
    primary: mainDesign,
    pairedRepairs: pairings,
    additional: designPilots.slice(-4),
    changes: followUps,
    delayed: delayedDesign,
    preservedSeatExtension: "seats",
    distinctNewProjects: 22,
    distinctPatterns: 23,
    candidates: visibleItems
      .filter(
        (i) =>
          i.topic.startsWith("lld:") &&
          (i.kind === "coding" || i.kind === "debugging") &&
          i.topic !== "lld:reservation",
      )
      .map((i) => ({
        id: i.id,
        adapter: pairings[i.id] ?? ready.get(i.id),
        category: pairings[i.id]
          ? "linked repair"
          : i.id.startsWith("pattern-")
            ? "implementation"
            : "machine coding",
      })),
  },
  beforeK3: { contracts: 59, ready: 53, lldCandidates: 63 },
  baseline: { ready: 11, java: 9, protected: 42, contracts: 875 },
  java: {
    modules,
    items,
    extensions: supplemental,
    distinctCoding: items.filter((i) => i.adapter).length,
    referenceOnly: 0,
    scope:
      "Canonical Hub items only. Extension IDs attach to an existing prompt without replacing its original grading. Chapter demonstrations are outside this denominator.",
  },
  deferred: {
    lld: visibleItems.filter(
      (x) => x.topic.startsWith("lld:") && groups["contract-required"].includes(x.id),
    ).length,
    dsa: addresses.size - 1,
  },
  practice: visibleItems.length,
  questionIndex: canonical.size,
  extraHubItems: visibleItems.filter((x) => !canonical.has(x.id)).length,
  aliasCount: Object.keys(aliases).length,
  dsaAddresses: addresses.size,
  dsaPlacements: [...addresses.values()].flat().length,
  counts,
  criteria: {
    "linked-repair": "Same behavioral contract as the paired implementation, counted once.",
    diagnostic: "Java prediction or debugging response with an existing dedicated assessment.",
    "execution-ready": "Java 21 behavioral adapter. Only the specified behavior is graded.",
    "protected-tests-required":
      "Existing authored Java implementation and fixtures. Needs protected cases and adapter review.",
    "contract-required": "Needs executable I/O or driver specification and protected tests.",
    subjective: "Interview, explanation or scenario with no automated quality score.",
    unsupported:
      "Other runtimes await isolation or this is a non-coding assessment, prediction, lab or revision.",
  },
  adapters: Object.fromEntries(ready),
  aliases,
  groups,
  dsaOccurrences: Object.fromEntries(addresses),
};
assert.equal(report.design.candidates.length, 63);
assert.ok(report.design.candidates.every((c) => c.adapter));
const text = JSON.stringify(report, null, 1) + "\n",
  file = "docs/java-execution-coverage.json";
if (process.argv.includes("--check")) assert.equal(text, readFileSync(file, "utf8"));
else writeFileSync(file, text);
console.log(report.practice, report.dsaAddresses, report.dsaPlacements, counts);
