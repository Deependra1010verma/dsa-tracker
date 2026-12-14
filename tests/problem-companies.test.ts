import assert from "node:assert/strict";
import test from "node:test";
import { companyAssociations, companyReport, problemCompanies } from "../src/utils/problemCompanies";
import { companyCatalog } from "../src/utils/companyCatalog";
import { problemAddress, safeWebUrl } from "../src/api/webUrl";
test("only valid dated learner reports appear as company associations", () => {
  assert.equal(
    companyReport("  GitHub  ", "2026-02-10"),
    "company/learner/2026-02-10/GitHub",
  );
  assert.equal(companyReport("GitHub", "2026-02-31"), undefined);
  assert.equal(companyReport("Name,other", "2026-02-10"), undefined);
  const tags = [
    "apple",
    "interview",
    "company/learner/yesterday/Apple",
    "company/learner/2026-02-10/GitHub",
    "company/learner/2026-02-12/Github",
  ];
  assert.deepEqual(
    problemCompanies(tags).map((c) => c.name),
    ["GitHub"],
  );
});

test("company evidence follows the exact provider URL across distinct occurrences", () => {
  const problem = { platformUrl: "https://leetcode.com/problems/search-in-rotated-sorted-array/", tags: [] };
  const duplicate = { ...problem, platformUrl: "https://www.leetcode.com/problems/search-in-rotated-sorted-array/description/?ref=fixture" };
  const reports = companyAssociations(problem);
  assert.equal(reports[0].name, "Amazon");
  assert.equal(reports[0].evidence[0].label, "Community-reported variant");
  assert.deepEqual(companyAssociations(duplicate), reports);
  for (const platformUrl of [
    "",
    "https://leetcode.com/problems/search-in-rotated-sorted-array-ii/",
    "https://leetcode.com.example.org/problems/search-in-rotated-sorted-array/",
    "https://leetcode.com@example.org/problems/search-in-rotated-sorted-array/",
  ]) {
    assert.deepEqual(companyAssociations({ ...problem, platformUrl }), []);
  }
  const combined = companyAssociations({ ...problem, tags: ["company/learner/2026-12-13/amazon"] });
  assert.equal(combined.length, 1);
  assert.equal(combined[0].name, "Amazon");
  assert.equal(combined[0].evidence.length, 2);
});

test("catalog references are canonical, attributed and unique per source", () => {
  const seen = new Set();
  for (const report of companyCatalog.reports) {
    assert.ok(safeWebUrl(report.url)?.startsWith("https://"));
    assert.equal(new Date(report.date).toISOString().slice(0, 10), report.date);
    for (const url of report.problems) {
      assert.ok(problemAddress(url)?.startsWith("leetcode.com/problems/"));
      const identity = JSON.stringify([report.company, report.url, problemAddress(url)]);
      assert.ok(!seen.has(identity), "duplicate source reference");
      seen.add(identity);
    }
  }
});
