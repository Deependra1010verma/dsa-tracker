// Read-only release checks. From the repository root, build first, then run
// node --import tsx docs/verification/batch-12-checks.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { bank, replay } from "../../src/api/career/domain.ts";
import { blank } from "../../src/api/career/contract.ts";
import { defaults } from "../../src/api/tutor/contract.ts";
import { challengePacks } from "../../src/api/dsaChallenge/content.ts";
import { applyChallenge, viewChallenge } from "../../src/api/dsaChallenge/session.ts";
import { makeBackup, tables } from "../../src/api/backup.ts";

const at = "2026-12-13T00:00:00.000Z";
const assets = new URL("../../dist/web/assets/", import.meta.url);
const bundles = readdirSync(assets).filter(p => p.endsWith(".js"))
  .map(p => readFileSync(new URL(p, assets), "utf8"));
const published = value => bundles.some(b => b.includes(value) || b.includes(JSON.stringify(value).slice(1, -1)));
const matches = [...bank.values()].filter(q => published(q.referenceText));
console.log("Written references present verbatim in browser assets:", matches.length, "of", bank.size);
for (const pack of challengePacks) {
  assert.equal([pack.blind.explanation, pack.transfer.explanation, pack.transfer.source].some(published), false);
}

let trials = 0;
for (const pack of challengePacks) {
  for (const seed of [0, 1, 2]) {
    const start = { content: pack.ref, seed, id: randomUUID(), attemptId: randomUUID(),
      version: 1, startedAt: at, practiceOnly: false, events: [] };
    assert.equal(viewChallenge(start).blind.answer, undefined);
    assert.equal(viewChallenge(start).transfer, undefined);
    const action = (state, command) => {
      const request = { ...command, operationId: randomUUID(), revision: state.events.length };
      const next = applyChallenge(state, request, new Date(at));
      assert.ok(next);
      assert.equal(applyChallenge(next, request, new Date(at)), next);
      return next;
    };
    const ready = action(start, { action: "blind-answer", choice: pack.blind.expected });
    const open = action(ready, { action: "open-transfer" });
    assert.equal(viewChallenge(open).transfer.solution, undefined);
    for (const seen of [false, true]) {
      const before = seen ? action(open, { action: "show-solution" }) : open;
      const done = action(before, { action: "transfer-answer", choice: pack.transfer.expected,
        output: pack.transfer.samples[seed].output });
      const answer = viewChallenge(done).transfer.answer;
      assert.equal(answer.correct, true);
      assert.equal(answer.heldOut, !seen);
      trials++;
    }
  }
}
console.log("Fresh and exposed DSA transfer projections and idempotent receipts:", trials);

const id = randomUUID();
const availability = { ...blank().availability, rules: [{ day: 1, kind: "Study", start: "08:00", end: "09:00" }] };
const block = { id, state: "planned", start: "2026-12-14T08:00:00.000Z", minutes: 20,
  settings: { ...defaults, minutes: 20 }, keys: ["fixture"], titles: ["Fixture"] };
const actions = [["availability", availability], ["plan", { blocks: [block] }], ["skip", { key: id }]];
const journal = { _id: "career@1", events: actions.map(([action, data], expected) => ({
  at, command: { id: randomUUID(), action, data, expected },
})) };
const original = JSON.stringify(journal);
assert.equal(replay(journal).blocks[0].state, "skipped");
const immutable = JSON.stringify(journal) === original;
console.log("Replay preserved input journal:", immutable);
const moved = JSON.parse(original);
moved.events[2].command.action = "move";
moved.events[2].command.data.start = "2026-12-14T08:10:00.000Z";
const expectedStart = moved.events[1].command.data.blocks[0].start;
const rows = Object.fromEntries(tables.map(table => [table, []]));
rows.career = [moved];
const afterMove = makeBackup(rows, "mongo");
const exact = afterMove.records.career[0].events[1].command.data.blocks[0].start === expectedStart;
console.log("Export preserved original scheduled instant after move:", exact);
rows.career = [JSON.parse(original)];
let afterSkip = true;
try {
  makeBackup(rows, "mongo");
} catch (error) {
  afterSkip = false;
  console.log("Export error after skip:", error.message);
}
if (matches.length || !immutable || !exact || !afterSkip) process.exitCode = 1;
