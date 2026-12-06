import { problemSeeds } from "../src/api/seed";
import { problemSeeds2 } from "../src/api/seed2";
import { problemSeeds3 } from "../src/api/seed3";

const urls = new Map<
  string,
  { curriculum: string; title: string; difficulty: string }[]
>();
for (const [index, set] of [
  problemSeeds,
  problemSeeds2,
  problemSeeds3,
].entries()) {
  for (const problem of set) {
    const entries = urls.get(problem.platformUrl) ?? [];
    entries.push({
      curriculum: "set" + (index + 1),
      title: problem.title,
      difficulty: problem.difficulty,
    });
    urls.set(problem.platformUrl, entries);
  }
}
const repeated = [...urls].filter(([, rows]) => rows.length > 1);
const conflicts = repeated.filter(
  ([, rows]) => new Set(rows.map((row) => row.difficulty)).size > 1,
);
console.log(
  JSON.stringify(
    {
      sets: [problemSeeds.length, problemSeeds2.length, problemSeeds3.length],
      distinctUrls: urls.size,
      repeatedUrls: repeated.length,
      difficultyDisagreements: conflicts.length,
      ...(process.argv.includes("--details") ? { conflicts, repeated } : {}),
    },
    null,
    2,
  ),
);
