import { problemAddress } from "../api/webUrl";

type PublicReport = {
  company: string;
  date: string;
  url: string;
  kind: "community" | "variant" | "official";
  problems: readonly string[];
};

const leetcode = (slug: string) => "https://leetcode.com/problems/" + slug + "/";

// Links and factual references only. The original reports stay at their sources.
export const companyCatalog = {
  version: "2026-12-13.1",
  reports: [
    {
      company: "Amazon",
      date: "2025-01-01",
      url: "https://www.jointaro.com/interviews/companies/amazon/experiences/software-development-engineer-sde-bengaluru-january-1-2025-no-offer-positive-a8ac4fa1/",
      kind: "community",
      problems: [leetcode("amount-of-time-for-binary-tree-to-be-infected"), leetcode("merge-intervals")],
    },
    {
      company: "Amazon",
      date: "2026-09-16",
      url: "https://leetcode.com/discuss/post/8523912/amazon-sde-2-interview-experience-by-ano-2sxp/",
      kind: "community",
      problems: [
        leetcode("longest-consecutive-sequence"),
        leetcode("remove-duplicates-from-sorted-array-ii"),
        leetcode("insert-delete-getrandom-o1"),
      ],
    },
    {
      company: "Amazon",
      date: "2026-10-17",
      url: "https://leetcode.com/discuss/post/8575909/amazon-sde-2-india-oct-2026-dsa-lld-roun-vk9s/",
      kind: "community",
      problems: [leetcode("next-greater-element-i")],
    },
    {
      company: "Amazon",
      date: "2026-10-17",
      url: "https://leetcode.com/discuss/post/8575909/amazon-sde-2-india-oct-2026-dsa-lld-roun-vk9s/",
      kind: "variant",
      problems: [leetcode("search-in-rotated-sorted-array")],
    },
    {
      company: "Apple",
      date: "2026-09-06",
      url: "https://leetcode.com/discuss/post/8504935/help-needed-for-apple-ai-assisted-coding-iygj/",
      kind: "variant",
      problems: [leetcode("time-based-key-value-store")],
    },
    {
      company: "Microsoft",
      date: "2026-01-14",
      url: "https://leetcode.com/discuss/post/7495317/microsoft-interview-experience-swe-gener-0cqi/",
      kind: "community",
      problems: [leetcode("copy-list-with-random-pointer"), leetcode("palindromic-substrings")],
    },
    {
      company: "Microsoft",
      date: "2026-03-02",
      url: "https://leetcode.com/discuss/post/7619101/",
      kind: "community",
      problems: [leetcode("meeting-rooms-ii")],
    },
    {
      company: "Microsoft",
      date: "2026-08-15",
      url: "https://leetcode.com/discuss/post/8461584/",
      kind: "community",
      problems: [leetcode("alien-dictionary")],
    },
  ] satisfies PublicReport[],
};

type Source = Omit<PublicReport, "problems">;
const reportsByProblem = new Map<string, Source[]>();
for (const { problems, ...report } of companyCatalog.reports) {
  for (const url of problems) {
    const address = problemAddress(url);
    if (!address) throw new Error("Invalid company catalog problem URL");
    const reports = reportsByProblem.get(address) ?? [];
    reports.push(report);
    reportsByProblem.set(address, reports);
  }
}

export function publicCompanyReports(url: string) {
  const address = problemAddress(url);
  return (address && reportsByProblem.get(address)) || [];
}
