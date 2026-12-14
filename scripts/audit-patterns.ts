// Offline inventory. Only immutable curriculum seeds are imported here.
import { writeFileSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { problemSeeds } from "../src/api/seed.js";
import { problemSeeds2 } from "../src/api/seed2.js";
import { problemSeeds3 } from "../src/api/seed3.js";
import {
  classify,
  classifyV1,
  familyNames,
  matchesFamily,
} from "../src/api/dsaChallenge/classification.js";
import { catalogV1 } from "../src/api/dsaChallenge/catalogV1.js";
import { problemAddress } from "../src/api/webUrl.js";

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const historical = process.argv.includes("--19b");
const lookup = historical ? classifyV1 : classify;
const rows = [problemSeeds, problemSeeds2, problemSeeds3].flatMap((seeds, i) =>
  seeds.map((s) => ({
    set: "set" + (i + 1),
    key: slug(s.topicSlug) + ":" + slug(s.title),
    title: s.title,
    section: s.roadmapSection,
    difficulty: s.difficulty,
    info: lookup(s.platformUrl),
    address: problemAddress(s.platformUrl)!,
  })),
);
const addresses = new Set(rows.map((r) => r.address));
assert.equal(rows.length, 938);
assert.equal(addresses.size, 721);
assert.equal(new Set(catalogV1.map((row) => row[0])).size, catalogV1.length);
for (const [key] of catalogV1) {
  assert.ok(addresses.has(key), key);
  const info = classifyV1("https://" + key);
  assert.ok(info.primary && !info.secondary.some((f) => f === info.primary));
  assert.equal(new Set(info.secondary).size, info.secondary.length);
}
const file = historical
  ? "docs/verification/batch-19b-placements.csv"
  : "docs/verification/batch-19c-placements.csv";
const lines = [
  [
    "edition",
    "set",
    "key",
    "title",
    "curriculum section",
    "difficulty",
    "provider address",
    "title variation",
    "difficulty conflict",
    "review",
    "confidence",
    "primary",
    "secondary",
    "foundation",
    "technique",
    "structure",
    "condition",
    "insight",
    "alternative",
    ...(historical
      ? []
      : [
          "cost",
          "support",
          "source or seed location",
          "remaining uncertainty",
          "identity check",
          "disposition",
        ]),
  ],
];
let variations = 0,
  conflicts = 0,
  duplicates = 0;
for (const address of [...addresses].sort()) {
  const group = rows.filter((r) => r.address === address);
  const variant = new Set(group.map((r) => slug(r.title))).size > 1;
  const conflict = new Set(group.map((r) => r.difficulty)).size > 1;
  variations += Number(variant);
  conflicts += Number(conflict);
  duplicates += Number(group.length > 1);
  for (const { info, set, key, title, section, difficulty } of group) {
    lines.push([
      info.edition,
      set,
      key,
      title,
      section ?? "",
      difficulty,
      address,
      variant ? "yes" : "",
      conflict ? "yes" : "",
      info.status,
      info.confidence,
      info.primary ?? "",
      info.secondary.join(" + "),
      info.prerequisites.join(" + "),
      info.technique ?? "",
      info.structure ?? "",
      info.constraint ?? "",
      info.insight,
      info.alternative ?? "",
      ...("evidence" in info && typeof info.evidence === "string"
        ? [
            info.complexity ?? "",
            info.evidence,
            info.evidence === "Public provider statement"
              ? "https://" + address
              : info.evidence === "19B individual review"
                ? "batch-19b-placements.csv"
                : info.primary
                  ? "src/api/seed" +
                    (set === "set1" ? "" : set.slice(-1)) +
                    ".ts · " +
                    key
                  : "",
            info.uncertainty,
            info.identity ?? "",
            info.status === "unverified"
              ? "externally constrained"
              : info.status,
          ]
        : []),
    ]);
  }
}
const body =
  lines
    .map((line) =>
      line.map((v) => JSON.stringify(v).replaceAll('\\"', '""')).join(","),
    )
    .join("\n") + "\n";
if (!historical && process.argv.includes("--write")) writeFileSync(file, body);
else
  assert.equal(
    readFileSync(file, "utf8") === body,
    true,
    "Run the audit with --write after reviewing catalog changes.",
  );
console.log({
  variations,
  conflicts,
  duplicates,
  uniqueKeys: new Set(rows.map((r) => r.key)).size,
});
for (const name of ["reviewed", "inferred", "unverified", ...familyNames]) {
  const group = rows.filter(
    (r) => r.info.status === name || matchesFamily(r.info, name),
  );
  console.log(
    name,
    group.length,
    new Set(group.map((r) => r.address)).size,
    new Set(
      group.filter((r) => r.info.status === "reviewed").map((r) => r.address),
    ).size,
  );
}
