import { isCapstoneRound } from "./contract.js";
import { kitReference } from "./kitReference.js";
import { briefs, externalCase, validWork, workReasons } from "./external.js";
import type { Event, Round, State } from "./contract.js";
import { cases } from "./defenses.js";

export const defenseCases = Object.entries(cases).map(([key, c]) => ({
  key,
  area: c.area,
}));
function requireValid(
  condition: unknown,
  message = "Invalid decision request.",
): asserts condition {
  if (!condition) throw new Error(message);
}
function response(x: unknown): x is string {
  return typeof x === "string" && x.length <= 2400 && !!x.trim();
}

export function applyDefense(s: State, e: Event) {
  const {
    at,
    command: { id, data: d },
  } = e;
  const { op, key } = d;
  const exact = (...keys: string[]) =>
    Object.keys(d).every((k) => k === "op" || keys.includes(k));
  if (op === "start") {
    const { minutes, guided } = d;
    const external = d.external === true;
    const project = d.project;
    if (project !== undefined)
      requireValid(!external && typeof project === "string" &&
        s.items.some(i => i.kind === "project" && i.id === project && !i.archived),
        "Choose an active private project.");
    requireValid(
      exact(
        "edition",
        "key",
        "minutes",
        "guided",
        ...(external ? ["external"] : ["project"]),
      ) &&
        d.edition === 1 &&
        typeof key === "string" &&
        Object.hasOwn(external ? briefs : cases, key) &&
        typeof minutes === "number" &&
        Number.isInteger(minutes) &&
        minutes >= (external ? 1 : 0) &&
        minutes <= 120 &&
        typeof guided === "boolean",
    );
    const prior = s.rounds.some(
      (r) => r.defense && !!r.defense.external === external && r.ids[0] === key,
    )
      ? [key]
      : [];
    s.rounds.push({
      id,
      config: {
        Mode: external ? briefs[key].mode : "Decision practice",
        Guidance: guided ? "Guided" : "Independent",
        Minutes: String(minutes),
      },
      project: project ?? "",
      ids: [key],
      start: at,
      end: minutes
        ? new Date(Date.parse(at) + minutes * 60000).toISOString()
        : "",
      finished: "",
      answers: {},
      drafts: {},
      reviews: {},
      followups: {},
      hints: [],
      reveals: [],
      sections: [],
      prior,
      defense: { edition: 1, ...(external ? { external: {} } : {}) },
    });
    return;
  }
  const r = s.rounds.find((x) => x.id === d.round);
  requireValid(r?.defense, "Unknown decision round.");
  const state = r.defense,
    q = r.ids[0],
    first = r.answers[q];
  if (op === "repair") {
    requireValid(
      exact("round", "text") &&
        r.finished &&
        first &&
        !state.repair &&
        response(d.text),
      "Write one new reflection after debrief.",
    );
    state.repair = { at, text: d.text };
    return;
  }
  const step = !first
    ? "first"
    : state.external && !state.external.run
      ? "run"
      : !state.follow
        ? "follow"
        : "done";
  const fields = ["round", "step", "base"];
  requireValid(
    !r.finished && d.step === step && d.base === (state.draft?.version ?? ""),
    "The round changed. Compare your draft with the saved response.",
  );
  if (op === "finish") {
    requireValid(exact(...fields));
    r.finished = at;
    return;
  }
  requireValid(
    step !== "done" && (!r.end || at < r.end),
    "This writing window has closed.",
  );
  if (op === "hint" || op === "reveal") {
    requireValid(op !== "reveal" || !isCapstoneRound(r));
    const list = op === "hint" ? r.hints : r.reveals;
    requireValid(exact(...fields) && !list.includes(step));
    list.push(step);
    return;
  }
  const { choice, text, confidence, help } = d;
  const reporting = !!state.external && step !== "first";
  const work = reporting ? d.work : undefined;
  if (reporting)
    requireValid(
      validWork(s, work),
      "Use a private file name or commit ID and a current project artifact. Compare changes before retrying.",
    );
  requireValid(
    (op === "submit" || op === "draft") &&
      exact(
        ...fields,
        "choice",
        "text",
        "confidence",
        "help",
        ...(reporting ? ["work"] : []),
      ) &&
      typeof confidence === "string" &&
      ["Certain", "Uncertain", "Unrated"].includes(confidence) &&
      typeof help === "boolean" &&
      typeof choice === "number" &&
      Number.isInteger(choice) &&
      choice >= -1 &&
      choice < 3 &&
      (step === "first" || choice === -1) &&
      typeof text === "string" &&
      text.length <= 2400,
  );
  const report =
    work === undefined
      ? {}
      : { work: work as import("./contract.js").WorkReport };
  if (op === "draft") {
    state.draft = { choice, text, confidence, help, version: id, ...report };
    return;
  }
  requireValid(
    response(text) && (step !== "first" || choice >= 0),
    "Choose a decision and explain your reasoning.",
  );
  const exposed = !!(
    report.work?.mistake === "exposure" ||
    state.external?.run?.exposed ||
    r.prior.length ||
    r.reveals.length ||
    s.rounds.some(
      (other) =>
        other !== r &&
        other.defense &&
        !!other.defense.external === !!state.external &&
        other.ids[0] === q &&
        (other.answers[q] ||
          other.finished ||
          other.hints.length ||
          other.reveals.length),
    )
  );
  const answer = {
    ...report,
    text,
    confidence,
    at,
    exposed,
    assisted:
      help ||
      report.work?.mistake === "hint" ||
      report.work?.mistake === "exposure" ||
      !!first?.assisted ||
      !!state.external?.run?.assisted ||
      !!r.hints.length ||
      r.config.Guidance === "Guided",
  };
  if (step === "first") {
    state.choice = choice;
    r.answers[q] = answer;
  } else if (step === "run") state.external!.run = answer;
  else state.follow = answer;
  delete state.draft;
}

// Only committed decisions select a branch. No parsing or grading of prose.
export function defenseView(r: Round) {
  const d = r.defense!,
    key = r.ids[0],
    c = d.external ? externalCase(key) : cases[key],
    a = r.answers[key];
  const branch = d.choice === undefined ? undefined : c.branches[d.choice];
  const guarded=isCapstoneRound(r);
  const compare = guarded ? !!r.finished && !!d.follow : !!r.finished || r.reveals.includes("follow");
  const showInitial =
    compare || (!guarded && (r.reveals.includes("first") || r.reveals.includes("run")));
  const risk = d.choice === c.miss;
  const follow = d.follow;
  const run = d.external?.run;
  const responses = [a, run, follow];
  const showChange = !d.external || !!run || (!guarded && !!r.finished);
  const reasons = [
    risk &&
      (c.discussion
        ? "Reconsider the assumption behind your opening."
        : "Your selected approach misses a constraint."),
    d.external && !run && (key.startsWith("hld:")?"No design submitted.":"No implementation report submitted."),
    !follow && (!d.external || run) && "You skipped the changed constraint.",
    ...[run, follow].map((x, i) => {
      const reason = x?.work && workReasons(x.work);
      return reason && (i ? "Change · " : "Original · ") + reason;
    }),
    responses.some((x) => x?.confidence === "Uncertain") &&
      "You marked a response uncertain.",
    responses.some((x) => x?.assisted) && "You used guidance or help.",
    responses.some((x) => x?.exposed) && "You had prior exposure.",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    area: c.area,
    ...(d.external ? { acceptance: briefs[key].acceptance } : {}),
    stem: c.stem,
    choices: c.branches.map((b) => b[0]),
    ...(guarded && d.external && a && !run ? (r.hints.includes("run") ? {hint:briefs[key].runHint} : {}) : r.hints.includes("first") || r.hints.includes("run")
      ? { hint: c.hint }
      : {}),
    ...(branch && showChange
      ? {
          prompt: branch[2],
          ...(r.hints.includes("follow") ? { followHint: branch[3] } : {}),
        }
      : {}),
    ...(showInitial ? { alternatives: c.branches.map((b) => b[1]) } : {}),
    ...(compare && branch ? { comparison: branch[4] } : {}),
    ...(guarded && d.external && compare ? { reference:key==="lld:requirements"?kitReference:briefs[key].reference } : {}),
    ...(r.finished && compare && branch
      ? {
          debrief: {
            discussion: !!c.discussion,
            risk,
            verdict: c.discussion
              ? risk
                ? "Challenge this assumption"
                : "Possible framing"
              : risk
                ? "Decision misses a constraint"
                : "Defensible decision",
            pending: !!reasons && !d.repair,
            reasons,
            repair: c.repair,
            lab: c.lab,
          },
        }
      : {}),
  };
}
