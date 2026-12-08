import assert from "node:assert/strict";
import test from "node:test";
import { journey, networkRef } from "../src/theory/network/trace.ts";
import {
  journeyCues,
  narrationRef,
  predictionBoundaries,
  spokenText,
} from "../src/theory/narration/journeyCues.ts";
import {
  dnsPrediction,
  protection,
  recallQuestions,
} from "../src/theory/network/content.ts";

test("versioned narration covers every frame with standalone bilingual captions", () => {
  assert.equal(narrationRef, networkRef + "/narration@1");
  const ids = new Set([
    "opening",
    ...(["cold", "warm", "missing"] as const).flatMap((scenario) =>
      journey(scenario).map((frame) => frame.id),
    ),
  ]);
  assert.deepEqual(Object.keys(journeyCues).sort(), [...ids].sort());
  for (const cues of Object.values(journeyCues))
    for (const [a, b] of cues) {
      assert.ok(a.length > 10 && b.length > 10);
      assert.notEqual(a, b);
      assert.ok(a.length < 340 && b.length < 340);
    }
  assert.equal(
    spokenText("DNS TCP TLS HTTPS SQL"),
    "D N S T C P T L S H T T P S S Q L",
  );
});

test("checkpoint cues stay neutral and independent recall has no narration", () => {
  assert.deepEqual(predictionBoundaries, ["lookup", "tcp"]);
  const answers = [
    ...(["cold", "warm", "missing"] as const).map(
      (s) => dnsPrediction(s).answer,
    ),
    protection.answer,
  ];
  for (const id of predictionBoundaries)
    for (const line of journeyCues[id].flat()) {
      for (const answer of answers) assert.ok(!line.includes(answer));
    }
  for (const prompt of recallQuestions) {
    assert.equal(Object.hasOwn(journeyCues, prompt.id), false);
    assert.ok(!JSON.stringify(journeyCues).includes(prompt.answer));
  }
});
