import { publicCompanyReports } from "./companyCatalog";

// Dated learner reports travel in the existing occurrence-specific tags array.
const prefix = "company/learner/";
export function companyReport(name: string, date: string) {
  const clean = name.trim().replace(/\s+/g, " ");
  if (
    !clean ||
    clean.length > 64 ||
    /[,/<>\p{Cc}]/u.test(clean) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  )
    return;
  const time = Date.parse(date + "T00:00:00Z");
  if (
    !Number.isFinite(time) ||
    new Date(time).toISOString().slice(0, 10) !== date
  )
    return;
  return prefix + date + "/" + clean;
}
export function problemCompanies(tags: readonly string[]) {
  const names = new Set<string>();
  return tags.flatMap((tag) => {
    if (!tag.startsWith(prefix)) return [];
    const [date, name] = tag.slice(prefix.length).split("/");
    if (
      !name ||
      companyReport(name, date) !== tag ||
      names.has(name.toLowerCase())
    )
      return [];
    names.add(name.toLowerCase());
    return [{ name, date, tag }];
  });
}


export function companyAssociations(problem: { platformUrl: string; tags: readonly string[] }) {
  type Evidence = { date: string; label: string; url?: string };
  const companies = new Map<string, { name: string; evidence: Evidence[] }>();
  function add(name: string, evidence: Evidence) {
    const key = name.toLowerCase();
    const company = companies.get(key) ?? { name, evidence: [] };
    company.evidence.push(evidence);
    companies.set(key, company);
  }
  for (const report of publicCompanyReports(problem.platformUrl)) {
    const labels = {
      official: "Company-published practice sample",
      community: "Community interview report",
      variant: "Community-reported variant",
    };
    add(report.company, { date: report.date, label: labels[report.kind], url: report.url });
  }
  for (const report of problemCompanies(problem.tags)) {
    add(report.name, { date: report.date, label: "Learner report · unverified" });
  }
  return [...companies.values()];
}
