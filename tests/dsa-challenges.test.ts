import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { observationFrom } from "../src/api/attemptEvidence";
import type { Attempt } from "../src/api/attempt";
import { challengePacks } from "../src/api/dsaChallenge/content";
import type { ChallengeCommand } from "../src/api/dsaChallenge/contract";
import { assessMastery } from "../src/api/dsaChallenge/mastery";
import { applyChallenge, validChallengeSessions, viewChallenge, type ChallengeSession } from "../src/api/dsaChallenge/session";

const anchor = challengePacks[0];
const stamp = (day: number) => new Date(Date.UTC(2026, 10, day));
function fresh(attemptId: string = randomUUID(), practiceOnly = false, seed: 0 | 1 | 2 = 0): ChallengeSession {
  return { version: 1, id: randomUUID(), content: anchor.ref, attemptId, seed, practiceOnly,
    startedAt: stamp(practiceOnly ? 9 : 4).toISOString(), events: [] };
}
function act(session: ChallengeSession, action: ChallengeCommand["action"], fields: Partial<ChallengeCommand> = {}, day = 8) {
  const cmd = { operationId: randomUUID(), revision: session.events.length, action, ...fields };
  const result = applyChallenge(session, cmd, stamp(day));
  assert.ok(result);
  assert.equal(applyChallenge(result, cmd, stamp(day)), result);
  return result;
}

test("active projections withhold transfer prompts, hints and answers until their own transitions", () => {
  let row = fresh();
  const blind = viewChallenge(row);
  assert.deepEqual(viewChallenge(row), blind);
  assert.equal(blind.transfer, undefined);
  assert.equal(blind.blind.answer, undefined);
  assert.equal(blind.blind.hint, undefined);
  assert.equal(applyChallenge(row, { operationId: randomUUID(), revision: 0, action: "open-transfer" }, stamp(8)), undefined);
  row = act(row, "blind-answer", { choice: "order", reasoning: "My private reasoning" });
  assert.equal(viewChallenge(row).blind.answer?.correct, true);
  row = act(row, "open-transfer");
  assert.ok(viewChallenge(row).transfer?.input);
  assert.equal(viewChallenge(row).transfer?.solution, undefined);
  assert.equal(viewChallenge(row).transfer?.hint, undefined);
  row = act(row, "show-solution");
  assert.match(viewChallenge(row).transfer?.solution?.source ?? "", /int main/);
  row = act(row, "transfer-answer", { choice: "batch", output: "3" });
  assert.equal(viewChallenge(row).transfer?.answer?.correct, true);
  assert.equal(viewChallenge(row).transfer?.answer?.heldOut, false);
  const retake = act(act(act(fresh(row.attemptId, true, 1), "blind-answer", { choice: "order" }, 9), "open-transfer", {}, 9),
    "transfer-answer", { choice: "batch", output: "-1" }, 9);
  assert.equal(viewChallenge(retake).transfer?.answer?.heldOut, false);
  const attempts = new Map([[row.attemptId, stamp(3).toISOString()]]);
  assert.equal(validChallengeSessions([row, retake], attempts, anchor.anchor), true);
  assert.equal(validChallengeSessions([row, { ...retake, practiceOnly: false }], attempts, anchor.anchor), false);
  assert.equal(validChallengeSessions([row, retake], new Map(), anchor.anchor), false);
  assert.equal(validChallengeSessions([row, retake], attempts, challengePacks[1].anchor), false);
});

function attempt(day: number, outcome: Attempt["outcome"] = "Solved independently", report = true): Attempt {
  return { id: randomUUID(), startedAt: stamp(day).toISOString(), finishedAt: stamp(day).toISOString(),
    outcome, hints: 0, lesson: "", ...(report ? { report: { source: "learner" } } : {}) };
}

test("mastery requires spaced independent reports, delayed recall and unassisted objective evidence", () => {
  const a = attempt(1);
  const b = attempt(2);
  const recall = { operationId: randomUUID(), outcome: "independent" as const, reviewedAt: stamp(3) };
  let row = act(act(fresh(a.id), "blind-answer", { choice: "order" }), "open-transfer");
  row = act(row, "transfer-answer", { choice: "batch", output: "3" });
  assert.equal(assessMastery([attempt(1, "Optimal solution", false)], [], [], stamp(9)).state, "insufficient");
  assert.equal(assessMastery([a], [recall], [row], stamp(9)).state, "developing");
  assert.equal(assessMastery([a, { ...b, finishedAt: a.finishedAt }], [recall], [row], stamp(9)).requirements[0].met, false);
  assert.equal(assessMastery([a, b], [recall], [], stamp(9)).next, "blind");
  const mastered = assessMastery([a, b], [recall], [row], stamp(9));
  assert.equal(mastered.state, "demonstrated");
  assert.ok(mastered.requirements.every(({ met }) => met));
  assert.equal(assessMastery([a, b, attempt(9, "Solved after explanation")], [recall], [row], stamp(10)).state, "needs-practice");
  const failed = { ...recall, outcome: "could-not-recall" as const, reviewedAt: stamp(10) };
  assert.equal(assessMastery([a, b], [recall, failed], [row], stamp(10)).next, "revision");
  const freshAttempts = [attempt(11), attempt(12)];
  const recovered = assessMastery([a, b, ...freshAttempts], [recall, failed, { ...recall, reviewedAt: stamp(13) }], [row], stamp(13));
  assert.equal(recovered.state, "demonstrated");
});

test("assisted checks, confirmed mistake recurrence and corrected labels carry separate meaning", () => {
  const a = attempt(1);
  const note = { categories: ["edge" as const], revision: 0, note: "", source: "learner" as const, at: stamp(8).toISOString() };
  const labeled = [a, attempt(2)].map((row) => ({ ...row, mistakeEdits: [{ ...note, operationId: randomUUID() }] }));
  assert.equal(assessMastery(labeled, [], [], stamp(9)).state, "needs-practice");
  labeled[1].mistakeEdits.push({ ...note, operationId: randomUUID(), revision: 1, categories: [] });
  assert.equal(assessMastery(labeled, [], [], stamp(9)).counts.repeatedLabels, 0);
  let row = act(fresh(a.id), "blind-hint");
  row = act(act(row, "blind-answer", { choice: "order" }), "open-transfer");
  row = act(act(row, "transfer-hint"), "transfer-answer", { choice: "batch", output: "3" });
  assert.equal(viewChallenge(row).blind.answer?.assisted, true);
  const result = assessMastery(labeled, [], [row], stamp(9));
  assert.equal(result.counts.blind, 0);
  assert.equal(result.counts.transfer, 0);
});


test("provider verdicts and local runner observations do not establish independence or transfer", () => {
  const observed = attempt(1, "Unreported", false);
  const sources = [
    observationFrom({ version: 1, kind: "judge-verdict", result: "accepted", operationId: randomUUID(), eventId: "provider-1" },
      { source: "external-judge", producer: "provider-v1" }, stamp(2))!,
    observationFrom({ version: 1, kind: "cpp-run-result", result: "passed", operationId: randomUUID(), eventId: "local-1" },
      { source: "local-cpp", producer: "runner-v1" }, stamp(2))!,
    observationFrom({ version: 1, kind: "problem-selected", operationId: randomUUID(), eventId: "client-1" },
      { source: "browser-extension", producer: "fixture-v1" }, stamp(2))!,
  ];
  const result = assessMastery([{ ...observed, evidence: sources }], [], [], stamp(3));
  assert.equal(result.state, "insufficient");
  assert.equal(result.counts.judgeVerified, 1);
  assert.equal(result.counts.localReported, 1);
  assert.equal(result.counts.observed, 1);
  assert.ok(result.requirements.every(({ met }) => !met));
});
