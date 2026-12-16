import assert from "node:assert/strict";
import test from "node:test";
import { studioRoutes, studioFor } from "../src/api/theory/javaPilot";
import { springConcepts } from "../src/theory/spring/content";
import { designConcepts } from "../src/theory/design/content";
import { trials, simulate, excerpt } from "../src/theory/studio/model";
import { stories } from "../src/theory/studio/stories";
import { flowChecks } from "../src/api/theory/flowFeedback";

const design = designConcepts.filter((c) => c.id.startsWith("lld:"));
const concepts = [...springConcepts, ...design];
test("30 Spring and 20 LLD editions use canonical IDs with distinct protected transfers", () => {
  assert.equal(springConcepts.length, 30);
  assert.equal(design.length, 20);
  const questions = new Set<string>();
  for (const { id } of concepts) {
    const ref = studioFor(id);
    assert.ok(ref, id);
    assert.deepEqual(studioRoutes[ref], [
      id.split(":")[0] + "/" + id + "/transfer",
      id,
    ]);
    assert.equal(new Set(stories[ref].map((b) => b.name)).size, 5);
    for (const { prompt, detail, hints } of Object.values(flowChecks[ref])) {
      questions.add(prompt.question);
      for (const options of [prompt.outcomes, prompt.mechanisms, hints])
        assert.equal(new Set(options).size, 3, id);
      assert.ok(detail.length > 25, id);
    }
  }
  assert.equal(questions.size, 100);
});

// Independently specified observable results in control order, including
// equivalent outcomes where the earlier gate prevents evaluating a later one.
const results: Record<string, string> = {
  "spring:boot": "too early|holds|loaded|permits",
  "spring:di": "Bank injected|No card|Ambiguous|Card injected",
  "spring:beans": "Same field|Same cached|Same captured|Distinct",
  "spring:autoconfig": "No exporter|Default exporter|Custom|backs off",
  "spring:configuration": "8|8|2|fails",
  "spring:profiles": "No candidate|queue|file|Ambiguous",
  "spring:mvc": "called|400|415|415",
  "spring:validation": "receives zero|rejects|Conversion fails|Never reaches",
  "spring:errors": "409|500|Filter must translate|Filter must handle",
  "spring:service": "No write|Stops|attempted|rejects",
  "spring:transactions": "Rolled back|survives|survives|survives",
  "spring:propagation":
    "Orders 1 · audits 1|Orders 0 · audits 0|Orders 1 · audits 1|Orders 0 · audits 1",
  "spring:repositories": "execute|missing column|creation fails|before SQL",
  "spring:pagination": "6, 5|7, 6|6, 5|6, 5",
  "spring:security-boundary": "401|401|200|404",
  "spring:security-filters": "API chain|denies|handles API|handles reports",
  "spring:cors": "readable|hidden|Sent after|Blocked",
  "spring:csrf": "Continue|Continue|403|Continue",
  "spring:testing": "One invalid|One valid|Zero|One validated",
  "spring:integration-tests": "No row|empty|leaked|removed",
  "spring:actuator": "Serve|Remove|Restart|Restart",
  "spring:metrics": "sets 1|sets 2|sets 10|sets 20",
  "spring:async": "misses|Join reports|rejection|No future",
  "spring:events": "lost|No committed|survives|rolled back",
  "spring:cache": "stale 10|load 12|fresh 12|accepted at 12",
  "spring:resilience": "Eligible|Unsafe|Too little|Unsafe",
  "spring:idempotency": "Replay|Conflict|New B|New claim",
  "spring:deployment": "interrupted|interrupted|interrupted|completes",
  "spring:security-testing": "403|403|succeeds|403 at owner",
  "spring:spring-interview": "unknown|cannot prove|survived|survived",
  "lld:requirements": "Wait|Claim|sold|sold",
  "lld:responsibilities": "105|105|105|108",
  "lld:value-objects": "Distinct 1|Distinct 2|Distinct 2|Distinct 2",
  "lld:boundaries": "One win|Two wins|One valid|refusal",
  "lld:uml": "Open, no|Deny, no|Open with|Deny with",
  "lld:strategy": "Ship paid|Premature|Ship after|Hold",
  "lld:factory": "Wrong token A|Explicit token B|Captured B|Per-call B",
  "lld:adapter": "12.00|12.50|12.00|12.00",
  "lld:decorator": "1 operation|1 operation|1 attempt|2 attempts",
  "lld:observer": "A and B succeed|skipped|Both complete|B completes",
  "lld:state": "intents 0|intents 0|intents 1|intents 1",
  "lld:commands": "Restores Elm|Loses Ash|Accept inverse|preserves Ash",
  "lld:repository": "5 leaks three|5 leaks one|2 accurate|4 accurate",
  "lld:errors": "Safe|Optional|Risk|Reconcile",
  "lld:concurrency": "Tickets 1|Tickets 2|Tickets 1|Tickets 1",
  "lld:testing": "Valid|Expired|Valid|Valid",
  "lld:reservation": "Incorrectly|Correctly|Preserves|Releases",
  "lld:scheduler": "Rejected 2|Rejected 1|Rejected 1|Rejected 0",
  "lld:refactoring": "Discount 2|Discount 2|Discount 1|Discount 2",
  "lld:lld-interview": "One winner|Both can sell|One committed|One winner",
};
test("all 200 spring and design input pairs expose their settings and expected decision", () => {
  assert.deepEqual(
    Object.keys(results).sort(),
    concepts.map((c) => c.id).sort(),
  );
  for (const [id, row] of Object.entries(results)) {
    const ref = studioFor(id)!;
    const codes = new Set<string>();
    assert.match(trials[ref].boundary, /^Simulation/);
    for (const [i, expected] of row.split("|").entries()) {
      const choice = [Math.floor(i / 2), i % 2, 0];
      codes.add(excerpt(ref, choice));
      const result = simulate(ref, choice).at(-1)!;
      assert.ok(result.includes(expected), id + " " + choice + " " + result);
    }
    assert.equal(codes.size, 4, id);
  }
});
