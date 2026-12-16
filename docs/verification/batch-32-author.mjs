// Offline checks against the Spring oracle and independent deterministic models.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { backend } from "../../src/api/engineering/backend.ts";
import { walks } from "../../src/components/investigationWalks.ts";

const oracle = JSON.parse(
  readFileSync(
    new URL("../../src/theory/spring/verifiedCases.json", import.meta.url),
    "utf8",
  ),
);
const request = (id) => oracle.requests.find((r) => r.id === id);
const tx = (id) => oracle.transactions.find((r) => r.id === id);
const { boundary, wiring, transport, checkout } = backend;
assert.deepEqual(
  boundary.initial.model.values.map((row) => row.slice(1)),
  ["unauthenticated", "forbidden", "created"].map((id) => [
    String(request(id).status),
    String(request(id).orders),
  ]),
);
assert.deepEqual(
  boundary.return.model.values.map((row) => row.slice(1)),
  ["invalid", "created", "conflict"].map((id) => [
    String(request(id).status),
    String(request(id).stock),
  ]),
);
assert.deepEqual(
  wiring.return.model.values.map((row) => row.slice(1)),
  ["checked", "checked-rollback"].map((id) => [
    String(tx(id).orders),
    String(tx(id).stock),
  ]),
);
assert.deepEqual([tx("requires-new").audit, tx("required").audit], [1, 0]);

// A fresh connection, exact DNS identities only, no redirects or early data.
function client(address, latency, identity) {
  if (!address) return "DNS";
  if (latency >= 200) return "TCP";
  if (identity !== "api.example.test") return "TLS";
  return "HTTP";
}
assert.equal(client(false, 0, "api.example.test"), "DNS");
assert.equal(client(true, 2, "other.example.test"), "TLS");
assert.deepEqual(
  [180, 220].map((ms) => client(true, ms, "other.example.test")),
  ["TLS", "TCP"],
);
assert.deepEqual(
  transport.return.model.values.map((row) => row[1]),
  [180, 220].map((ms) =>
    client(true, ms, "api.example.test") === "HTTP" ? "Yes" : "No",
  ),
);
assert.deepEqual(
  checkout.initial.model.values.map((row) => row[2]),
  [40, 100].map((ms) => String(Number(ms < 80))),
);
const observed = checkout.return.board.events;
const emptyIds = new Set(
  observed
    .filter((e) => e[3] === "sql" && e[4].includes("zero rows"))
    .map((e) => e[2]),
);
assert.equal(emptyIds.size, checkout.return.expected[1]);
assert.ok(!emptyIds.has(checkout.return.board.focus));
const late = walks.find((w) => w.board.focus === "Z2").board.events;
assert.equal(late[4][0] - late[3][0], 14);
for (const track of Object.values(backend))
  for (const stage of [track.initial, track.return]) {
    const b = stage.board;
    assert.equal(b.events[0][2], b.focus);
    assert.ok(stage.board.claims[stage.expected[0] - 1]);
    assert.ok(stage.model.values.length >= 2);
    assert.ok(stage.repair.every((step) => step.trim().length > 20));
  }
console.log(
  "Spring oracle, simulated phase boundaries, pool outcomes, late commit, empty result and twelve stage contracts passed.",
);
