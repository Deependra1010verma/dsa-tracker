import { localAdmission } from "../execution/admission.js";
import { Router } from "express";
import { randomUUID } from "node:crypto";
import { validPreferenceVersion as uuid } from "../studyPreferences.js";
import { loadHub, commitHub } from "../learning/hubStore.js";
import { lessons } from "./cases.js";
import { planExperiment, gradingEdition, paths, modes, tasks, type View, type Attempt, type Book } from "./contract.js";
import { validText, validDb, books, history, sign, signals } from "./records.js";
import { LocalPostgres, type SqlProvider } from "./provider.js";
export function postgres(
  memory: () => boolean,
  owner: string,
  enabled: boolean,
  provider: SqlProvider = new LocalPostgres(),
) {
  const router = Router();
  let current: { id: string; op: string; abort: AbortController } | undefined;
  router.all("/:id", async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    const id = req.params.id,
      meta = tasks.find((t) => t.id === id),
      lesson = lessons.get(id);
    const fail = (n: number, message: string) => res.status(n).json({ message });
    if (!lesson || !meta) return void fail(404, "Unknown SQL exercise");
    const { action, expected, op, source, mode, assisted, selection } = req.body ?? {};
    if (req.method === "POST" && action === "cancel" && uuid(op)) {
      if (current?.op === op && current.id === id) current.abort.abort();
      res.json({ op });
      return;
    }
    const mem = memory(),
      hub = await loadHub(mem),
      list = books(hub?.postgres);
    const existing = list.find((b) => b.id === id);
    const book: Book = existing ?? { id, version: "", source: "", hint: 0, history: [] };
    const log = history(book, owner),
      stats = signals(hub?.postgres, owner);
    const path = paths.find((p) => p.includes(id)),
      stage = path?.indexOf(id) ?? -1;
    const base = stats.find((x) => x.id === path?.[0]),
      transfer = stats.find((x) => x.id === path?.[1]);
    const due = transfer?.due,
      delay = !!due && Date.now() >= due;
    const retained = stats.some((x) => x.id === path?.[2] && x.retained);
    if (
      (stage === 1 && !base?.passed) ||
      (stage === 2 && !delay && !stats.some((x) => x.id === id && x.retained))
    )
      return void fail(
        403,
        "Pass the original exercise first. Delayed review requires an independent transfer and seven days.",
      );
    const canReview = log.some(
      (a) => a.mode === "submit" && ["wrong", "passed", "sample"].includes(a.result.status),
    );
    const carriedHelp =
      !!book.hint ||
      log.some((a) => a.assisted) ||
      !!(id.startsWith("pg17-") && hub?.sql?.some((a) => a.id === meta.question));
    if (req.method === "GET") {
      const checking = req.query.view === "editor" && enabled && !!process.env.CAREER_RECEIPT_KEY;
      const ready = !checking && !!(await provider.available(enabled));
      if (req.query.view === "readiness") return void res.json({ready});
      const view: View = {
        ...book,
        history: log,
        title: meta.title,
        question: meta.question,
        ready,
        ...(checking ? {checking} : {}),
        busy: current?.id === id ? current.op : undefined,
        expected: lesson.expected,
        schema: lesson.setup[0],
        prompt: lesson.prompt,
        write: lesson.write,
        hintText: lesson.hints.slice(0, book.hint),
        canReview,
        carriedHelp,
        solution: book.hint === 3 && canReview ? lesson.sql : undefined,
        review: canReview ? lesson.why : undefined,
        next:
          stage === 0 && base?.passed
            ? path?.[1]
            : stage === 1 && (delay || retained)
              ? path?.[2]
              : undefined,
        due: due && stage === 1 ? new Date(due).toISOString() : undefined,
      };
      res.json(view);
      return;
    }
    if (req.method !== "POST" || !uuid(op)) return void fail(400, "Invalid operation.");
    if (current?.id === id || book.version !== expected || log.some((a) => a.op === op))
      return void fail(409, "A newer draft or run exists. Compare the saved copy before retrying.");
    const save = async () => {
      book.version = randomUUID();
      for (let i = 0; i < 3; i++) {
        const row = await loadHub(mem),
          latest = books(row?.postgres);
        if ((latest.find((b) => b.id === id)?.version ?? "") !== expected) return false;
        const postgres = [...latest.filter((b) => b.id !== id), book].map((b) => JSON.stringify(b));
        if (!validDb(postgres)) return false;
        if (
          await commitHub(mem, row?.version ?? null, {
            _id: "bank",
            marks: [],
            ...row,
            postgres,
            version: randomUUID(),
          })
        )
          return true;
      }
      return false;
    };
    if (action === "save" && validText(source)) book.source = source;
    else if (action === "hint" && book.hint < 2) book.hint++;
    else if (action === "reference" && canReview) book.hint = 3;
    else if (
      action === "execute" &&
      modes.includes(mode) &&
      source === book.source &&
      typeof assisted === "boolean"
    ) {
      if (mode === "compare" && !planExperiment(id))
        return void fail(400, "Use the query plan lesson.");
      if (!source.trim() && !["inspect", "sessions", "compare"].includes(mode))
        return void fail(400, "Write or select a query first.");
      const image = await provider.available(enabled);
      if (!image)
        return void fail(503, "PostgreSQL unavailable. Save and retry after starting Docker.");
      if (current) return void fail(429, "Another query is running. Retry shortly.");
      const abort = new AbortController();
      current = { id, op, abort };
      const closed = () => abort.abort();
      res.once("close", closed);
      try {
        const text =
          mode !== "submit" &&
          validText(selection) &&
          selection.trim() &&
          source.includes(selection)
            ? selection
            : source;
        const out = await localAdmission.run(
          "sql",
          abort.signal,
          () => provider.submit({ id, source: text, mode }, image, abort.signal),
          { status: "cancelled" as const, ms: 0 },
        );
        if (mode !== "inspect" && mode !== "sessions" && out.status !== "offline") {
          const attempt: Attempt = {
            op,
            mode,
            ...(gradingEdition(id) === 2 ? {edition:2 as const} : {}),
            source: text,
            assisted: carriedHelp || assisted,
            at: new Date().toISOString(),
            image,
            result: { ms: out.ms, status: out.status },
            signature: "",
          };
          attempt.signature = sign(owner, id, attempt);
          book.history.unshift(attempt);
          if (!(await save()))
            return void fail(409, "History changed or full. Keep your draft and export a backup.");
        }
        res.json({ out, version: book.version });
        return;
      } finally {
        res.off("close", closed);
        current = undefined;
      }
    } else return void fail(400, "Invalid query or unavailable action.");
    if (!(await save()))
      return void fail(409, "Draft changed or storage full. Keep your local copy.");
    res.json({ version: book.version });
  });
  return router;
}
