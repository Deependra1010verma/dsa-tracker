import {practicalTrackFor} from "../learning/advancedJavaPractice.js";
import {assessment,assignment} from "../browser/assessment.js";
import { localAdmission } from "./admission.js";
import { browserChains, isBrowser, isGuidedBrowser, connected } from "../browser/catalog.js";
import { browserRunner, supportsBrowserContract, supportsDelivery, validActions } from "../browser/provider.js";
import { Router } from "express";
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { validPreferenceVersion as uuid } from "../studyPreferences.js";
import { commitHub, loadHub } from "../learning/hubStore.js";
import {
  allPilots as pilots,
  gradingEdition,
  reviews,
  designPilots,
  validSource,
  type Attempt,
  type Code,
  type Notebook,
  type View,
  type Job,
} from "./contract.js";
import { work } from "../learning/javaWork.js";
import { books, pack, progress, hash, modes, sign, trusted, validStoredBooks } from "./records.js";
import { advancedTask, bootChains, isBoot } from "../boot/catalog.js";
import { programs as webPrograms } from "../boot/cases.js";

import { chains as ormChains, isOrm } from "../persistence/catalog.js";
import { programs } from "../persistence/cases.js";
import { LocalPersistence } from "../persistence/provider.js";
const persistence = new LocalPersistence();
const bootRunner = new LocalPersistence(true);
import { spec } from "./java.js";

import type { Round } from "../career/contract.js";
import { designPasses, designDue, practicalTrackProgress } from "./records.js";
import { LocalWorker, type ExecutionProvider } from "./provider.js";
import { preview, release } from "../browser/session.js";
const previews = new Set<string>();
const running = new Map<
  Code,
  {
    op: string;
    controller: AbortController;
    hash: string;
    mode: string;
    phase: "queued" | "running";
  }
>();
export function execution(
  memory: () => boolean,
  owner: string,
  enabled: boolean,
  priorHelp: (id: Code, mem: boolean) => Promise<boolean>,
  provider: ExecutionProvider = new LocalWorker(),
  interview: (topic: string) => Promise<Round | undefined> = async () => undefined,
  intake:()=>Promise<number>=async()=>0,
) {
  const router = Router();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });
  router.all("/:id", async (req, res) => {
    const pilot = pilots.find((x) => x[0] === req.params.id);
    if (!pilot) {
      res.sendStatus(404);
      return;
    }
    const [id, topic, question, title] = pilot;
    const blind=assessment(id)
    if (blind && (await intake()) < (id === "ui-routing" ? 5 : 3))
      return void res.status(403).json({
        message: "Complete the preceding support desk milestones first.",
      });
    const mem = memory(),
      browser = isBrowser(id),
      boot = isBoot(id),
      orm = isOrm(id) || boot || browser,
      chains = [...ormChains, ...bootChains, ...browserChains],
      runner = browser ? browserRunner : boot ? bootRunner : orm ? persistence : provider,
      task = blind?assignment(id):browser
        ? (await import("../browser/tasks.js")).programs.get(id)!
        : boot
          ? webPrograms.get(id)!
          : orm
            ? programs.get(id)!
            : spec(id);
    if (!task) return void res.sendStatus(404);
    const checking = req.method === "GET" && req.query.view === "editor" && enabled && !!process.env.CAREER_RECEIPT_KEY;
    let image =
      !checking && (req.method === "GET" || req.body?.action === "start")
        ? await (boot ? bootRunner.available(enabled, advancedTask(id)) : runner.available(enabled))
        : "";
    if (browser && image && connected(id) && !(await bootRunner.available(enabled))) image = "";
    if(blind&&!supportsDelivery(image))image=""
    if(browser && (req.method === "GET" || req.body?.mode==="submit") && !supportsBrowserContract(id,image))image="";
    const row = await loadHub(mem);
    const notebooks = books(row?.code);
    const stage = progress(notebooks, owner);
    if (
      (id === "transfer" && !stage.guided) ||
      (id === "recall" && (!stage.due || Date.now() < stage.due))
    ) {
      res.status(403).json({
        message:
          id === "transfer"
            ? "Pass Total invoice cents first."
            : "Complete independent refund reconciliation and return after seven days.",
      });
      return;
    }
    const track = practicalTrackFor(id);
    const path = track && practicalTrackProgress(notebooks,owner,track);
    if (id===track?.transfer && !path?.original) {
      return void res.status(403).json({message:"Pass the original exercise first."});
    }
    if (id===track?.delayed && (!path?.due || Date.now()<path.due)) {
      return void res.status(403).json({message:"Pass the changed exercise independently and return seven days later."});
    }
    const family = chains.find((c) => c[1] === id);
    const base = id==="ui-routing"?"ui-intake":family
      ? family[0]
      : id.startsWith("change-desk-")
        ? (id.slice(7) as Code)
        : undefined;
    const desk = orm ? undefined : (base ?? (id.startsWith("desk-") ? id : undefined));
    const primary = desk && ["desk-kit", "desk-hold", "desk-" + pilot[1].slice(4)].includes(desk);
    const round =
      primary ||
      (browser &&
        ["frontend:races", "frontend:focus", "frontend:testing", "frontend:performance"].includes(
          topic,
        ))
        ? await interview(pilot[1])
        : undefined;
    const active = round && !round.finished ? round : undefined;
    const timed = !!active && active.config.Guidance === "Independent";
    const parent = Object.entries(reviews).find(([, child]) => child === id)?.[0] as
      Code | undefined;
    const delay = parent ? designDue(notebooks, parent, owner) : undefined;
    // Keep the baseline attached to the first signed attempt, even after a new base pass.
    const candidates = base ? designPasses(notebooks, base, owner) : [];
    const linked =
      base &&
      notebooks
        .find((b) => b.id === id)
        ?.history.find((a) => a.previous && a.round === active?.id && trusted(owner, id, a))
        ?.previous;
    const prior =
      candidates.find((a) => a.op === linked) ??
      candidates.find((a) => !active || (a.round === active.id && a.withinTime));
    if (active && active.defense?.choice === undefined) {
      res
        .status(403)
        .json({ message: "Lock your plan in Interview Lab before opening the project." });
      return;
    }
    if (base && (!prior || (active && !active.defense?.external?.run))) {
      res.status(403).json({
        message: "Pass the original submission and lock any active interview report first.",
      });
      return;
    }
    if (parent && (!delay || Date.now() < delay)) {
      res
        .status(403)
        .json({ message: "Pass the changed project independently and return seven days later." });
      return;
    }
    if (req.method === "GET" && req.query.view === "readiness")
      return void res.json({ready: !!image});
    const continuation=browser&&parent?designPasses(notebooks,parent,owner).find(a=>!a.assisted&&a.source.files["Api.java"]&&a.previous):undefined;
    const isDesign = !!desk || (!!parent && !orm) || designPilots.some((p) => p[0] === id);
    const changed = desk ? (("change-" + desk) as Code) : undefined;
    const due = designDue(notebooks, id, owner);
    const material = work.find((w) => w.id === id);
    const starter =
      id === "ui-delegation"
        ? {
            ...task.starter,
            files: { ...task.starter.files, "shelf.js": "// Delegate clicks from the shelf." },
          }
        : isGuidedBrowser(id)
          ? {
              ...task.starter,
              files: {
                ...task.starter.files,
                "Solution.tsx":
                  'import {useState,useEffect} from "react";\nexport default function Solution(){\n  return <main>Start here</main>\n}',
              },
            }
          : task.starter;
    let book: Notebook = notebooks.find((b) => b.id === id) ?? {
      id,
      source: prior && (!orm || (browser && prior.source.files["Api.java"])) ? { ...prior.source, input: task.sample[0] } : continuation ? {...continuation.source,input:task.sample[0]} : starter,
      hint: 0,
      history: [],
      version: randomUUID(),
    };
    const version = notebooks.find((b) => b.id === id)?.version ?? null;
    const attempts = book.history.filter((a) => trusted(owner, id, a));
    // A read can observe a committed receipt before the writer receives its acknowledgement.
    const flight = running.get(id);
    const current = flight && !attempts.some((a) => a.op === flight.op) ? flight : undefined;
    const accepted = designPasses(notebooks, id, owner)[0];
    const canReview =
      !blind && !active &&
      (!desk || !!base) &&
      attempts.some(
        (a) =>
          a.mode === "submit" &&
          !["infrastructure", "cancelled", "compile"].includes(a.result.status),
      );
    if (req.method === "GET") {
      const view: View = {
        id,
        title,
        brief: task.brief+(id==="ui-return"?" Connected delivery extension only. Finance needs a credit summary after customer returns. GET /api/summary requires the same authorization as stock (401 if absent). Return JSON numbers available (current stock), credited (units returned once despite replay), receipts (event count). Explain how a duplicate affects the credit ledger.":id==="ui-uncertain"?" Connected delivery extension only. Retain the original session login, paged receipt reads and logout as you add stock. The old client must see the new balance of A after recovery and lose access on expiry.":""),
        example: task.example,
        format: task.format,
        sample: task.sample,
        starter,
        repair: isGuidedBrowser(id) && book.hint && !timed ? task.starter : undefined,
        version,
        source: book.source,
        ready: !!image,
        ...(checking ? {checking} : {}),
        phase: current?.phase,
        pending: current?.op,
        history: attempts,
        archive: book.archive,
        timed,
        until: active?.end,
        rubric: isDesign,
        requests: task.requests,
        requestLabels: task.requestLabels,
        persistence: task.persistence,
        base: orm ? undefined : prior?.source,
        restricted: timed||blind,
        follow:
          !active && desk && !base
            ? "Pass the base tests to unlock a customer change and carry your files forward. The combined solution is available after attempting the change."
            : undefined,
        next:
          id===track?.base && path?.original ? track?.transfer
            : id===track?.transfer && path?.due && Date.now()>=path.due ? track.delayed
            : orm && accepted && chains.some((c) => c[0] === id)
            ? chains.find((c) => c[0] === id)![1]
            : due && Date.now() >= due
              ? reviews[id]
              : desk &&
                  !base &&
                  accepted &&
                  (!active ||
                    (active.defense?.external?.run &&
                      designPasses(notebooks, id, owner).some(
                        (a) => a.round === active.id && a.withinTime,
                      )))
                ? changed
                : id === "window" && stage.guided
                  ? "transfer"
                  : id === "transfer" && stage.due && Date.now() >= stage.due
                    ? "recall"
                    : id === "jupiter" && canReview
                      ? "testkit"
                      : id === "rank" && canReview
                        ? "dispatch"
                        : id === "imports" && canReview
                          ? "calendar"
                          : id === "once" && canReview
                            ? "rollup"
                            : undefined,
        due: id===track?.transfer && path?.due ? new Date(path.due).toISOString() : due
          ? new Date(due).toISOString()
          : id === "transfer" && stage.due
            ? new Date(stage.due).toISOString()
            : undefined,
        review:
          canReview && task.review
            ? task.review
            : canReview && material
              ? { why: material.why, change: material.change }
              : undefined,
        hints: timed ? [] : task.hints.slice(0, book.hint),
        canReview,
        reference: book.hint >= 3 && canReview ? task.reference : undefined,
        advice:
          book.history.length > attempts.length
            ? "Imported work has unverified receipts. Re-run before claiming credit."
            : undefined,
      };
      res.json(view);
      return;
    }
    const { action, op, expected, source, mode, assisted, target } = req.body ?? {};
    const error = (status: number, message: string) => res.status(status).json({ message });
    if (req.method !== "POST" || !uuid(op)) return void error(400, "Invalid operation");
    if (action === "stop") {
      if (current?.op === op) current.controller.abort();
      res.json({ op });
      return;
    }
    const scope = owner + ":" + id;
    if (browser && action === "release") {
      release(scope, req.body.session);
      res.json({ op });
      return;
    }
    if (browser && action === "preview") {
      const { width, actions } = req.body;
      if (
        !(await browserRunner.available(enabled)) ||
        (connected(id) && !(await bootRunner.available(enabled)))
      )
        return void error(503, "Browser image unavailable");
      if (
        current ||
        version !== expected ||
        !validSource(source, true) ||
        !isDeepStrictEqual(source, book.source)
      )
        return void error(409, "Save before previewing");
      if (
        ![360, 768, 1100].includes(width) ||
        !validActions(actions) ||
        (req.body.session !== undefined && !uuid(req.body.session))
      )
        return void error(400, "Invalid preview action");
      if (previews.has(id) || previews.size >= 2) return void error(429, "Preview busy");
      const token = new AbortController();
      previews.add(id);
      res.once("close", () => token.abort());
      try {
        const image = await browserRunner.available(enabled);
        const result = await preview(
          scope,
          { op, id, source, mode: "custom", runtime: "browser", edition: gradingEdition(id) },
          image,
          width,
          actions,
          req.body.session,
          token.signal,
        );
        res.json(result);
      } finally {
        previews.delete(id);
      }
      return;
    }
    if (action === "start") {
      const prior = attempts.find((a) => a.op === op);
      if (prior) {
        if (!isDeepStrictEqual(source, prior.source) || prior.mode !== mode)
          return void error(409, "Operation already used.");
        res.json({ op });
        return;
      }
      if (current?.op === op) {
        if (!validSource(source, browser) || current.hash !== hash(source) || current.mode !== mode)
          return void error(409, "Operation already used.");
        res.json({ op });
        return;
      }
    }
    if (current || version !== expected)
      return void error(409, "Work changed. Review the saved copy before continuing.");
    async function save(b: Notebook) {
      for (let retry = 0; retry < 5; retry++) {
        const latest = await loadHub(mem);
        if ((books(latest?.code).find((x) => x.id === id)?.version ?? null) !== version)
          return false;
        const code = [...books(latest?.code).filter((x) => x.id !== id), b].map(pack);
        if (!validStoredBooks(code)) return false;
        if (
          await commitHub(mem, latest?.version ?? null, {
            _id: "bank",
            marks: [],
            ...latest,
            code,
            version: randomUUID(),
          })
        )
          return true;
      }
      return false;
    }
    if (action === "start") {
      if (active && Date.now() >= Date.parse(active.end))
        return void error(409, "Round expired. Finish in Interview Lab to continue practice.");
      if (!image) return void error(503, "Start the isolated worker first.");
      if (
        !version ||
        !validSource(source, browser) ||
        !isDeepStrictEqual(source, book.source) ||
        !modes.includes(mode) ||
        (browser && mode === "custom") ||
        typeof assisted !== "boolean"
      )
        return void error(409, "Save this source version before running.");
      if (running.size >= 4) return void error(429, "Worker queue full. Retry shortly.");
      if (
        book.history.length >= 200 ||
        JSON.stringify(row?.code).length + JSON.stringify(source).length > 638000
      )
        return void error(413, "History is full. Export your workspace before continuing.");
      const controller = new AbortController();
      running.set(id, { op, controller, mode, hash: hash(source), phase: "queued" });
      const job: Job = {
        op,
        id,
        source,
        mode,
        edition: gradingEdition(id),
        ...(id==="ui-routing"&&prior?{baseline:prior.source}:{}),
        runtime: browser ? "browser" : boot ? "spring" : orm ? "hibernate" : "java21",
      };
      const linkedExercise = id===track?.transfer ? path?.original?.op : id===track?.delayed ? path?.transfer?.op : undefined;
      async function run() {
        let result = await localAdmission.run(
          browser ? "browser" : boot ? "spring" : orm ? "hibernate" : "java21",
          controller.signal,
          () =>
            runner.submit(job, image, controller.signal, () => {
              const active = running.get(id);
              if (active && active.op === op) active.phase = "running";
            }),
          { status: "cancelled" as const },
        );
        if (controller.signal.aborted) result = { status: "cancelled" };
        const attempt: Attempt = {
          op,
          source,
          ...(prior || linkedExercise ? { previous: prior?.op ?? linkedExercise } : {}),
          ...(active
            ? { round: active.id, withinTime: !!active.end && Date.now() <= Date.parse(active.end) }
            : {}),
          hash: hash(source),
          mode,
          edition: job.edition,
          at: new Date().toISOString(),
          image,
          assisted:
            assisted ||
            ((!orm || (browser && !!prior?.source.files["Api.java"])) && !!prior?.assisted) ||
            id === "web-checkout" ||
            id.startsWith("fix-") ||
            id.startsWith("bug-") ||
            (orm &&
              !family &&
              !parent &&
              (!!notebooks.find((b) => b.id === (boot ? "bug-" : "fix-") + id.slice(4))?.hint ||
                !!row?.sql?.some((r) => r.id.split("/")[0] === question.split("/")[0]))) ||
            !!(changed && notebooks.find((b) => b.id === changed)?.hint) ||
            !!(!orm && base && notebooks.find((b) => b.id === base)?.hint) ||
            !!(
              active &&
              (active.answers[topic]?.assisted || active.defense?.external?.run?.assisted)
            ) ||
            !!(
              round &&
              (round.hints.length ||
                round.reveals.length ||
                round.config.Guidance === "Guided" ||
                round.prior.length ||
                (round.finished && round.defense?.follow))
            ) ||
            (isDesign &&
              Object.entries(task.reference)
                .filter(([f]) => f === (desk ? "project/Solution.java" : "Main.java"))
                .every(([f, s]) => source.files[f]?.replace(/\s/g, "") === s.replace(/\s/g, ""))) ||
            (isDesign && !desk && !parent) ||
            (["transfer", "recall",track?.transfer,track?.delayed].includes(id) &&
              source.files["Main.java"].replace(/\s/g, "") ===
                task.reference["Main.java"].replace(/\s/g, "")) ||
            book.hint > 0 ||
            attempts.some((a) => a.assisted) ||
            (await priorHelp(id, mem)),
          result,
          signature: "",
        };
        attempt.signature = sign(owner, id, attempt);
        await save({ ...book, history: [attempt, ...book.history], version: randomUUID() });
      }
      void run()
        .catch(() => console.warn("Java result unavailable. Retry from saved source."))
        .finally(() => {
          if (running.get(id)?.op === op) running.delete(id);
        });
      res.status(202).json({ op });
      return;
    }
    if (action === "save" && validSource(source, browser)) book = { ...book, source };
    else if (action === "archive" && attempts.some((a) => a.op === target)) {
      const list = book.archive ?? [];
      book = {
        ...book,
        archive: list.includes(target) ? list.filter((x) => x !== target) : [...list, target],
      };
    } else if (action === "hint" && !blind && !timed && book.hint < 2)
      book = { ...book, hint: book.hint + 1 };
    else if (action === "reference" && canReview) book = { ...book, hint: 3 };
    else return void error(400, "Invalid files or unavailable action.");
    book = { ...book, version: randomUUID() };
    if (!(await save(book)))
      return void error(
        409,
        "Saved work changed or workspace limit reached. Keep your local copy.",
      );
    res.json({ version: book.version });
  });
  return router;
}
