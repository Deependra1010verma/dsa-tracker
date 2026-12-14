// Read a portable MongoDB backup without connecting to a database.
import { readFile } from "node:fs/promises";
import { decodeBackup, type Rows } from "../src/api/backup";
import { problemAddress } from "../src/api/webUrl";
import { companyCatalog, publicCompanyReports } from "../src/utils/companyCatalog";

const file = process.argv[2];
if (!file) throw new Error("Supply a local v5 workspace backup.");
const { problems }: Rows = decodeBackup(JSON.parse(await readFile(file, "utf8")), "mongo");
const groups = new Map<string, { count: number; titles: Set<string> }>();
let unkeyed = 0;
for (const { platformUrl, title } of problems) {
  const key = typeof platformUrl === "string" ? problemAddress(platformUrl) : undefined;
  if (!key) { unkeyed++; continue; }
  const group = groups.get(key) ?? { count: 0, titles: new Set<string>() };
  group.count++;
  group.titles.add(String(title).toLowerCase().replace(/[^a-z0-9]/g, ""));
  groups.set(key, group);
}

const coverage = new Map<string, { canonical: number; occurrences: number }>();
let matched = 0, matchedOccurrences = 0, matchedWithMultipleTitles = 0;
for (const [key, group] of groups) {
  const companies = new Set(publicCompanyReports("https://" + key).map(report => report.company));
  if (!companies.size) continue;
  matched++;
  matchedOccurrences += group.count;
  if (group.titles.size > 1) matchedWithMultipleTitles++;
  for (const company of companies) {
    const count = coverage.get(company) ?? { canonical: 0, occurrences: 0 };
    count.canonical++;
    count.occurrences += group.count;
    coverage.set(company, count);
  }
}

console.log(JSON.stringify({
  version: companyCatalog.version,
  occurrences: problems.length,
  canonical: groups.size,
  unkeyed,
  duplicateGroups: [...groups.values()].filter(g => g.count > 1).length,
  canonicalWithMultipleTitles: [...groups.values()].filter(g => g.titles.size > 1).length,
  matched,
  matchedWithMultipleTitles,
  matchedOccurrences,
  unmatchedCanonical: groups.size - matched,
  unmatchedOccurrences: problems.length - matchedOccurrences,
  coverage: Object.fromEntries(coverage),
}, null, 2));
