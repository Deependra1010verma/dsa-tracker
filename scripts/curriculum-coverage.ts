import { problemSeeds, topicSeeds } from "../src/api/seed";
import { problemSeeds2, topicSeeds2 } from "../src/api/seed2";
import { problemSeeds3, topicSeeds3 } from "../src/api/seed3";
import type { ProblemSeed } from "../src/api/types";

const sets = [
  { name: "Set 1", problems: problemSeeds, topics: topicSeeds },
  { name: "Set 2", problems: problemSeeds2, topics: topicSeeds2 },
  { name: "Set 3", problems: problemSeeds3, topics: topicSeeds3 },
];
function canonicalLink(raw: string) {
  const url = new URL(raw);
  const host = url.hostname.replace(/^www\./, "");
  const path = url.pathname.replace(/\/$/, "");
  return host + path;
}
function frequency(labels: string[]) {
  const counts = new Map<string, number>();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  return [...counts].sort(([a], [b]) => a.localeCompare(b));
}
const all = sets.flatMap((set) => set.problems);
const unique = new Map<string, string[]>();
for (const set of sets) {
  for (const problem of set.problems) {
    const key = canonicalLink(problem.platformUrl);
    const memberships = unique.get(key) ?? [];
    memberships.push(set.name);
    unique.set(key, memberships);
  }
}
function difficulty(rows: ProblemSeed[]) {
  return ["Easy", "Medium", "Hard"].map((level) => rows.filter((row) => row.difficulty === level).length);
}

console.log("# Curriculum coverage tables\n");
console.log("Links are grouped by hostname and path with the leading www, trailing slash, query and fragment stripped. Exact row metadata drives section and pattern counts. The link proxy can miss aliases across websites or distinct URLs for the same task. Counts describe seed entries.");
console.log("\n| Curriculum | Entries | Distinct links | Easy | Medium | Hard |\n| --- | ---: | ---: | ---: | ---: | ---: |");
for (const set of sets) {
  console.log(`| ${set.name} | ${set.problems.length} | ${new Set(set.problems.map((p) => canonicalLink(p.platformUrl))).size} | ${difficulty(set.problems).join(" | ")} |`);
}
console.log(`| Combined | ${all.length} | ${unique.size} | ${difficulty(all).join(" | ")} |`);
const duplicates = [...unique.values()].filter((memberships) => memberships.length > 1);
console.log("\n## Repeated links\n\n| Distribution | Link groups |\n| --- | ---: |");
console.log(`| All repeated groups | ${duplicates.length} |`);
for (const [label, n] of frequency(duplicates.map((memberships) => `${memberships.length} occurrences`))) console.log(`| ${label} | ${n} |`);
console.log(`| Repeated only within a single set | ${duplicates.filter((memberships) => new Set(memberships).size === 1).length} |`);
console.log(`| Repeated across sets | ${duplicates.filter((memberships) => new Set(memberships).size > 1).length} |`);

for (const set of sets) {
  console.log(`\n## ${set.name} by topic and subsection\n\n| Topic | Entries | Easy | Medium | Hard | Sections and counts |\n| --- | ---: | ---: | ---: | ---: | --- |`);
  for (const topic of set.topics) {
    const rows = set.problems.filter((p) => p.topicSlug === topic.slug);
    const sections = frequency(rows.map((p) => p.roadmapSection || "Unsectioned")).map(([name, n]) => `${name} (${n})`).join(", ");
    console.log(`| ${topic.name} | ${rows.length} | ${difficulty(rows).join(" | ")} | ${sections || "—"} |`);
  }
}
console.log("\n## Explicit pattern labels\n\nCounts normalize case and surrounding whitespace. Related names remain separate and the labels do not constitute an independent taxonomy.\n");
const patterns = new Set(all.map((p) => p.pattern?.trim().toLowerCase() || "unlabeled"));
const patternOf = (p: ProblemSeed) => p.pattern?.trim().toLowerCase() || "unlabeled";
console.log("| Pattern | Set 1 | Set 2 | Set 3 |\n| --- | ---: | ---: | ---: |");
for (const label of [...patterns].sort()) {
  console.log(`| ${label} | ${sets.map((set) => set.problems.filter((p) => patternOf(p) === label).length).join(" | ")} |`);
}
