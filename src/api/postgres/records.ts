import { createHmac } from "node:crypto";
import { validPreferenceVersion as uuid } from "../studyPreferences.js";
import { gradingEdition, modes, paths, tasks, type Book, type Attempt } from "./contract.js";
export const validText = (s: unknown): s is string =>
  typeof s === "string" && s.length <= 8000 && !s.includes("\0");
export function books(raw?: string[]): Book[] {
  return (raw ?? []).map((s) => JSON.parse(s));
}
export function validDb(raw?: string[]) {
  if (raw === undefined) return true;
  try {
    if (
      !Array.isArray(raw) ||
      !raw.length ||
      raw.length > tasks.length ||
      JSON.stringify(raw).length > 700000 ||
      raw.some((x) => typeof x !== "string")
    )
      return false;
    const list = books(raw);
    return (
      new Set(list.map((b) => b.id)).size === list.length &&
      list.every(
        (b) =>
          Object.keys(b).length === 5 &&
          uuid(b.version) &&
          tasks.some((t) => t.id === b.id) &&
          [0, 1, 2, 3].includes(b.hint) &&
          validText(b.source) &&
          Array.isArray(b.history) &&
          b.history.length <= 100 &&
          new Set(b.history.map((a) => a.op)).size === b.history.length &&
          b.history.every(
            (a) =>
              Object.keys(a).length === (a.edition === undefined ? 8 : 9) &&
              (a.edition === undefined || (a.edition === 2 && a.edition === gradingEdition(b.id))) &&
              uuid(a.op) &&
              typeof a.at === "string" &&
              new Date(a.at).toISOString() === a.at &&
              modes.includes(a.mode) &&
              validText(a.source) &&
              typeof a.assisted === "boolean" &&
              /^sha256:[a-f0-9]{64}$/.test(a.image) &&
              Object.keys(a.result).length === 2 &&
              Number.isSafeInteger(a.result.ms) &&
              ["passed", "sample", "ran", "wrong", "error", "cancelled", "offline"].includes(
                a.result.status,
              ) &&
              typeof a.signature === "string" &&
              a.signature.length === 64,
          ),
      )
    );
  } catch {
    return false;
  }
}
export function sign(owner: string, id: string, a: Attempt) {
  return createHmac("sha256", process.env.CAREER_RECEIPT_KEY!)
    .update(
      JSON.stringify([
        "postgres17-v1",
        owner,
        id,
        a.op,
        a.at,
        a.image,
        a.assisted,
        a.mode,
        a.source,
        a.result.status,
        a.result.ms,
        ...(a.edition === undefined ? [] : [a.edition]),
      ]),
    )
    .digest("hex");
}
export function history(book: Book | undefined, owner: string) {
  return (
    book?.history.filter(
      (a) => !!process.env.CAREER_RECEIPT_KEY && a.signature === sign(owner, book.id, a),
    ) ?? []
  );
}
export function signals(raw: string[] | undefined, owner: string) {
  const all = books(raw);
  return all.map((b) => {
    const task = tasks.find((t) => t.id === b.id)!;
    const log = history(b, owner),
      submits = log.filter((a) => a.mode === "submit"),
      passes = submits.filter((a) => a.result.status === "passed");
    const clean = passes.filter((a) => !a.assisted),
      path = paths.find((p) => p.includes(b.id));
    const times = (i: number) =>
      history(
        all.find((v) => v.id === path?.[i]),
        owner,
      )
        .filter((a) => a.mode === "submit" && a.result.status === "passed" && !a.assisted)
        .map((a) => Date.parse(a.at));
    const base = Math.min(
        ...history(
          all.find((v) => v.id === path?.[0]),
          owner,
        )
          .filter((a) => a.mode === "submit" && a.result.status === "passed")
          .map((a) => Date.parse(a.at)),
      ),
      transfer = Math.min(...times(1).filter((d) => d >= base)),
      due = transfer + 604800000;
    const retained = times(2).some((d) => d >= due);
    return {
      ...task,
      written: !!b.source.trim(),
      runs: log.filter((a) => ["run", "submit"].includes(a.mode)).length,
      plans: log.filter(
        (a) => ["plan", "analyze", "compare"].includes(a.mode) && a.result.status === "ran",
      ).length,
      example: submits.some((a) => ["sample", "passed"].includes(a.result.status)),
      passed: passes.length,
      assisted: passes.some((a) => a.assisted),
      independent: !!clean.length,
      failed: ["wrong", "sample", "error"].includes(submits[0]?.result.status ?? ""),
      reference: b.hint === 3,
      transfer: b.id === path?.[1] && Number.isFinite(transfer),
      retained: b.id === path?.[2] && retained,
      due: b.id === path?.[1] && Number.isFinite(due) && !retained ? due : undefined,
    };
  });
}
