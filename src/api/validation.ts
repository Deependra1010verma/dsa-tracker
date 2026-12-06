import type { RequestHandler } from "express";

import { safeWebUrl } from "./webUrl.js";

export function literalSearch(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const textFields = [
  "title",
  "topicId",
  "problemId",
  "platformName",
  "roadmapSection",
  "shortNote",
  "longNote",
  "codeSnippet",
  "codeSnippetLang",
  "mistakeLog",
  "mistakeTrigger",
  "mistakeReason",
  "mistakeFix",
  "invariant",
  "pattern",
  "compareBruteForce",
  "compareOptimized",
  "compareWhyBetter",
  "summary",
  "content",
];
const enums: Record<string, string[]> = {
  difficulty: ["Easy", "Medium", "Hard"],
  status: ["unsolved", "solved", "revisit", "skipped"],
  importance: ["Essential", "Important", "Good to Know"],
  category: [
    "Data Structures",
    "Algorithmic Patterns",
    "Mistakes & Anti-Patterns",
    "Interview Strategy",
    "Language & Syntax",
    "System Design",
  ],
};
function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}
function invalidField(body: Record<string, unknown>) {
  for (const key of textFields) {
    if (key in body && typeof body[key] !== "string") return key;
  }
  for (const key of ["title", "topicId", "platformName"]) {
    if (key in body && !(body[key] as string).trim()) return key;
  }
  if ("platformUrl" in body && !safeWebUrl(body.platformUrl))
    return "platformUrl";
  if (body.confidence != null && !["needs-practice", "with-hints", "independent"].includes(body.confidence as string)) return "confidence";
  for (const [key, values] of Object.entries(enums))
    if (key in body && !values.includes(body[key] as string)) return key;
  for (const key of [
    "priority",
    "rating",
    "revisionStage",
    "revisionCount",
    "days",
  ]) {
    const n = body[key];
    if (
      key in body &&
      (typeof n !== "number" || !Number.isSafeInteger(n) || n < 0)
    )
      return key;
  }
  if ("days" in body && (Number(body.days) < 1 || Number(body.days) > 30))
    return "days";
  if ("rating" in body && Number(body.rating) > 10) return "rating";
  if ("isPinned" in body && typeof body.isPinned !== "boolean")
    return "isPinned";
  for (const key of [
    "solvedAt",
    "revisitAt",
    "lastRevisionAt",
    "nextRevisionAt",
    "revisionCompletedAt",
    "occurredAt",
  ]) {
    const value = body[key];
    if (
      value != null &&
      (typeof value !== "string" || !Number.isFinite(Date.parse(value)))
    )
      return key;
  }
  for (const key of ["tags", "keyTakeaways"]) {
    const list = body[key];
    if (
      key in body &&
      (!Array.isArray(list) ||
        list.length > 500 ||
        !list.every((v) => typeof v === "string"))
    )
      return key;
  }
  for (const [key, required] of [
    ["prerequisites", "title"],
    ["mistakesToAvoid", "mistake"],
    ["codeSnippets", "code"],
  ]) {
    const list = body[key];
    if (!(key in body)) continue;
    if (
      !Array.isArray(list) ||
      list.length > 500 ||
      !list.every(
        (v) =>
          isRecord(v) &&
          typeof v[required] === "string" &&
          Object.values(v).every((field) => typeof field === "string") &&
          (!v.platformUrl || safeWebUrl(v.platformUrl)),
      )
    )
      return key;
  }
  const intervals = body.srsIntervals;
  if (
    "srsIntervals" in body &&
    (!Array.isArray(intervals) ||
      !intervals.length ||
      intervals.length > 20 ||
      !intervals.every((v) => Number.isInteger(v) && v > 0 && v <= 365))
  )
    return "srsIntervals";
}

export const validateWrite: RequestHandler = (req, res, next) => {
  if (typeof req.query.search === "string" && req.query.search.length > 200) {
    res
      .status(400)
      .json({ message: "Search must be 200 characters or fewer." });
    return;
  }
  if (!["PATCH", "POST"].includes(req.method)) return next();
  const body = req.body ?? {};
  const field = isRecord(body) ? invalidField(body) : "body";
  if (field) {
    res.status(400).json({ message: `Invalid ${field}.` });
    return;
  }
  if (
    req.method === "POST" &&
    req.path === "/problems" &&
    !["title", "topicId", "platformName", "platformUrl"].every((k) => body[k])
  ) {
    res
      .status(400)
      .json({ message: "Provide a title, topic, platform and link." });
    return;
  }
  req.body = body;
  next();
};
