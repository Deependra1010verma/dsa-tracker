import { bootChains } from "../boot/catalog.js";
import { chains as persistenceChains } from "../persistence/catalog.js";
import {practicalTrackFor, type PracticalTrack} from "../learning/advancedJavaPractice.js";
import { createHash, createHmac } from "node:crypto";
import { validPreferenceVersion as uuid } from "../studyPreferences.js";
import {
  labels,
  reviews,
  allPilots as pilots,
  validSource,
  gradingEdition,
  type Attempt,
  type Notebook,
  type Code,
  type Source,
} from "./contract.js";

export const hash = (s: Source) =>
  createHash("sha256")
    .update(JSON.stringify([Object.entries(s.files).sort(), s.input]))
    .digest("hex");
export const modes = ["compile", "run", "custom", "submit"];
const hex = (s: unknown) => typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
const only = (x: object, keys: string[]) =>
  x && typeof x === "object" && !Array.isArray(x) && Object.keys(x).every((k) => keys.includes(k));
// JSON envelopes keep Java file paths out of Mongo field names and v5 EJSON keys.
export function books(raw: string[] = []): Notebook[] {
  return raw.map((x) => {
    const book: Notebook = JSON.parse(x);
    const sources = new Map<string, Source>();
    for (const a of book.history) {
      if (typeof a.source === "string") {
        const earlier = sources.get(a.source);
        if (!earlier || a.source !== a.hash) throw Error("Invalid source link");
        a.source = earlier;
      } else sources.set(a.hash, a.source);
    }
    return book;
  });
}
export function pack(book: Notebook) {
  const saved = new Set<string>();
  return JSON.stringify({
    ...book,
    history: book.history.map((a) => {
      if (saved.has(a.hash)) return { ...a, source: a.hash };
      saved.add(a.hash);
      return a;
    }),
  });
}
export function progress(rows: Notebook[], owner: string) {
  const passes = (id: Code) =>
    rows
      .find((b) => b.id === id)
      ?.history.filter(
        (a) => a.mode === "submit" && a.result.status === "accepted" && trusted(owner, id, a),
      ) ?? [];
  const first = passes("transfer")
    .filter((a) => !a.assisted)
    .map((a) => Date.parse(a.at));
  const due = first.length ? Math.min(...first) + 7 * 86400000 : undefined;
  return {
    guided: passes("window").length > 0,
    due,
    retained:
      due !== undefined && passes("recall").some((a) => !a.assisted && Date.parse(a.at) >= due),
  };
}
export function validStoredBooks(raw?: string[]) {
  if (raw === undefined) return true;
  if (
    !Array.isArray(raw) ||
    raw.length > pilots.length ||
    !raw.every((x) => typeof x === "string") ||
    JSON.stringify(raw).length > 700000
  )
    return false;
  try {
    return validBooks(books(raw));
  } catch {
    return false;
  }
}
export function validBooks(rows?: Notebook[]) {
  return (
    rows === undefined ||
    (Array.isArray(rows) &&
      rows.length <= pilots.length &&
      JSON.stringify(rows.map(pack)).length <= 700000 &&
      rows.every(
        (b) =>
          only(b, ["id", "source", "hint", "history", "version", "archive"]) &&
          pilots.some(([id]) => b.id === id) &&
          uuid(b.version) &&
          validSource(b.source, b.id.startsWith("ui-")) &&
          Number.isInteger(b.hint) &&
          b.hint >= 0 &&
          b.hint <= 3 &&
          Array.isArray(b.history) &&
          b.history.length <= 200 &&
          (b.archive === undefined ||
            (Array.isArray(b.archive) &&
              b.archive.length <= b.history.length &&
              new Set(b.archive).size === b.archive.length &&
              b.archive.every((op) => b.history.some((a) => a.op === op)))) &&
          b.history.every(
            (a) =>
              only(a, [
                "op",
                "round",
                "withinTime",
                "previous",
                "source",
                "hash",
                "at",
                "mode",
                "assisted",
                "result",
                "signature",
                "image",
                "edition",
              ]) &&
              uuid(a.op) &&
              (a.previous === undefined || uuid(a.previous)) &&
              (a.round === undefined
                ? a.withinTime === undefined
                : typeof a.round === "string" &&
                  a.round.length <= 100 &&
                  typeof a.withinTime === "boolean") &&
              validSource(a.source, b.id.startsWith("ui-")) &&
              a.hash === hash(a.source) &&
              (a.edition === 1 || a.edition === gradingEdition(b.id)) &&
              hex(a.signature) &&
              typeof a.image === "string" &&
              /^sha256:[a-f0-9]{64}$/.test(a.image) &&
              typeof a.assisted === "boolean" &&
              modes.includes(a.mode) &&
              typeof a.at === "string" &&
              Number.isFinite(Date.parse(a.at)) &&
              only(a.result, ["trace", "status", "stdout", "stderr", "ms", "group"]) &&
              (a.result.group === undefined ||
                (typeof a.result.group === "string" && a.result.group.length < 80)) &&
              typeof a.result.status === "string" &&
              Object.hasOwn(labels, a.result.status) &&
              [a.result.trace, a.result.stdout, a.result.stderr].every(
                (x) => x === undefined || (typeof x === "string" && x.length <= 4096),
              ) &&
              (a.result.ms === undefined || Number.isSafeInteger(a.result.ms)),
          ) &&
          new Set(b.history.map((a) => a.op)).size === b.history.length,
      ) &&
      new Set(rows.map((b) => b.id)).size === rows.length)
  );
}
export function sign(owner: string, id: Code, a: Attempt) {
  return createHmac("sha256", process.env.CAREER_RECEIPT_KEY ?? "")
    .update(
      JSON.stringify([
        owner,
        id,
        a.edition,
        a.op,
        a.hash,
        a.mode,
        a.at,
        a.assisted,
        a.image,
        a.result.status,
        a.result.ms,
        a.result.stdout,
        a.result.stderr,
        ...(a.result.trace !== undefined ? ["trace", a.result.trace] : []),
        ...(a.result.group ? [a.result.group] : []),
        ...(a.round || a.previous ? [a.round, a.withinTime, a.previous] : []),
      ]),
    )
    .digest("hex");
}
export function trusted(owner: string, id: Code, a: Attempt) {
  return (
    hex(process.env.CAREER_RECEIPT_KEY) &&
    hash(a.source) === a.hash &&
    a.signature === sign(owner, id, a)
  );
}
export function receipt(
  question: string,
  a: Attempt,
): import("../career/readiness.js").ExecutionReceipt {
  return {
    edition: 1,
    question,
    attempt: a.op,
    runner: a.image,
    testEdition: "java21/" + a.edition,
    completedAt: a.at,
    assisted: a.assisted,
    source: "isolated-verifier",
    outcome:
      a.mode !== "submit" || ["cancelled", "infrastructure"].includes(a.result.status)
        ? "inconclusive"
        : a.result.status === "accepted"
          ? "passed"
          : "failed",
  };
}
export function designPasses(rows: Notebook[], id: Code, owner: string) {
  return (
    rows
      .find((b) => b.id === id)
      ?.history.filter(
        (a) => a.mode === "submit" && a.result.status === "accepted" && trusted(owner, id, a),
      ) ?? []
  );
}
export function designDue(rows: Notebook[], id: Code, owner: string) {
  const track = [...persistenceChains, ...bootChains.filter(([id])=>id==="web-transactions")].find(([, changed]) => changed === id);
  const base = track ? designPasses(rows, track[0], owner) : undefined;
  const times = designPasses(rows, id, owner)
    .filter((a) => !a.assisted && a.previous &&
      (!base || base.some((first) => first.op === a.previous && first.at <= a.at)))
    .map((a) => Date.parse(a.at));
  return reviews[id] && times.length ? Math.min(...times) + 604800000 : undefined;
}
export function signals(raw: string[] | undefined, owner: string) {
  const notebooks = books(raw),
    stage = progress(notebooks, owner);

  return notebooks.map((b) => {
    const track = practicalTrackFor(b.id);
    const ranking = track && practicalTrackProgress(notebooks,owner,track);
    const rows = b.history.filter((a) => trusted(owner, b.id, a));

    const failures = rows.filter((a) =>
      ["wrong", "compile", "runtime", "timeout", "memory", "output"].includes(a.result.status),
    );
    const last = rows.find((a) => !["cancelled", "infrastructure"].includes(a.result.status));
    const [, topic, question, title] = pilots.find((p) => p[0] === b.id)!;
    const designDate = designDue(notebooks, b.id, owner);
    const parent = Object.entries(reviews).find(([, child]) => child === b.id)?.[0] as
      Code | undefined;
    const date = parent ? designDue(notebooks, parent, owner) : undefined;
    const checked = designPasses(notebooks, b.id, owner);
    const submissions = rows.filter((a) => a.mode === "submit").map((a) => receipt(question, a));
    const passed = submissions.filter((a) => a.outcome === "passed");
    return {
      id: b.id,
      topic,
      question,
      title,
      latest: submissions[0],
      api: topic.startsWith("spring:")
        ? {
            responses: rows.filter((a) => !!a.result.trace).length,
            tests: rows.filter((a) => a.mode === "custom" && a.result.status === "ran").length,
            editedTests: rows.filter(
              (a) => a.mode === "custom" && a.result.group?.startsWith("Edited"),
            ).length,
            verified: checked.length,
            database: checked.filter(
              (a) => a.result.trace?.includes(" entries ") || a.result.trace?.includes(" entries("),
            ).length,
          }
        : undefined,
      compiled: rows.filter((a) => a.result.status === "compiled").length,
      optimized:
        (b.id.startsWith("fix-") || b.id.startsWith("bug-")) &&
        checked.some((pass) =>
          rows.some(
            (a) =>
              a.at < pass.at &&
              a.result.group === "Read budget" &&
              Number.parseInt(a.result.trace ?? "") > Number.parseInt(pass.result.trace ?? ""),
          ),
        ),
      samples: rows.filter((a) => a.result.status === "sample").length,
      refactored: b.id.startsWith("change-desk-") && checked.some((a) => a.previous),
      referenceViewed: b.hint === 3,
      timed: checked.some((a) => a.withinTime),
      designDue:
        designDate &&
        !designPasses(notebooks, reviews[b.id]!, owner).some(
          (a) => !a.assisted && Date.parse(a.at) >= designDate,
        )
          ? designDate
          : undefined,
      designRetained: !!date && checked.some((a) => !a.assisted && Date.parse(a.at) >= date),
      changed:
        (b.id.startsWith("change-desk-") ||
          !!reviews[b.id] ||
          b.id === track?.transfer ||
          b.id === "solo" ||
          b.id === "transfer") &&
        passed.some((a) => !a.assisted),
      transfer: b.id === track?.transfer ? !!ranking?.transfer : b.id === "transfer" && !!stage.due,
      reviewDue: b.id === track?.transfer && !designPasses(notebooks,track.delayed,owner).some(a=>!a.assisted && a.previous===ranking?.transfer?.op)
        ? ranking?.due : b.id === "transfer" && !stage.retained ? stage.due : undefined,
      retained: b.id === track?.delayed
        ? !!ranking?.due && checked.some(a=>!a.assisted && a.previous===ranking?.transfer?.op && Date.parse(a.at)>=ranking.due!)
        : b.id === "recall" && stage.retained,
      runs: rows.filter((a) => ["sample", "ran", "wrong", "accepted"].includes(a.result.status))
        .length,
      ...(b.id.startsWith("ui-")
        ? {
            delivery: rows
              .filter(
                (a) =>
                  a.mode === "submit" &&
                  a.result.status === "accepted" &&
                  a.source.files["Api.java"] &&
                  a.result.trace?.startsWith("Connected project v1 · "),
              )
              .map((a) => ({
                op: a.op,
                at: a.at,
                assisted: a.assisted,
                current: a.hash === hash(b.source),
                effective: a.result.trace?.split("\n").at(-1)?.endsWith("· complete") === true,
                handover: [
                  "Setup",
                  "Architecture",
                  "API",
                  "Health",
                  "Limitations",
                  "Incident",
                  "Rollback",
                  "Customer",
                ].filter((k) =>
                  (a.source.files["Runbook.md"] ?? "")
                    .split("\n")
                    .some(
                      (line) =>
                        line.startsWith(k + " — ") && line.slice(k.length + 3).trim().length >= 10,
                    ),
                ).length,
              })),
          }
        : {}),
      passed: passed.length,
      independent: passed.some((a) => !a.assisted),
      failure: last && failures.includes(last) ? last.result.status : undefined,
      repeats: failures.filter((a) => a.result.status === last?.result.status).length,
    };
  });
}

export function practicalTrackProgress(rows:Notebook[],owner:string,track:PracticalTrack) {
  const original = designPasses(rows,track.base,owner).filter(a=>a.edition===gradingEdition(track.base)).at(-1);
  const transfer = designPasses(rows,track.transfer,owner)
    .filter(attempt=>!attempt.assisted && original && attempt.previous===original.op && Date.parse(attempt.at)>=Date.parse(original.at)).at(-1);
  const due = transfer ? Date.parse(transfer.at)+604800000 : undefined;
  return {original,transfer,due};
}
