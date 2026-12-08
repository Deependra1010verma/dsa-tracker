import assert from "node:assert/strict";
import test from "node:test";
import {
  dnsPrediction,
  protection,
  recallQuestions,
} from "../src/theory/network/content.ts";
import {
  address,
  host,
  journey,
  path,
  recover,
  scenarios,
  start,
  url,
} from "../src/theory/network/trace.ts";

test("cold DNS follows resolver referrals before new TCP, TLS, HTTP and rendering", () => {
  const frames = journey("cold");
  assert.deepEqual(frames, journey("cold"));
  const target = new URL(url);
  assert.deepEqual(
    [target.protocol, target.hostname, target.pathname],
    ["https:", host, path],
  );
  assert.deepEqual(
    frames.map((f) => f.id),
    [
      "url",
      "lookup",
      "recurse",
      "root",
      "tld",
      "authority",
      "deliver",
      "tcp",
      "tls",
      "http",
      "render",
    ],
  );
  assert.deepEqual(
    frames.slice(3, 6).map((f) => f.messages.map(([from, to]) => [from, to])),
    [
      [
        ["recursive", "root"],
        ["root", "recursive"],
      ],
      [
        ["recursive", "tld"],
        ["tld", "recursive"],
      ],
      [
        ["recursive", "authority"],
        ["authority", "recursive"],
      ],
    ],
  );
  assert.equal(frames[6].messages.at(-1)?.[2], address);
  assert.deepEqual(
    frames[7].messages.map((m) => m[2]),
    ["SYN", "SYN-ACK", "ACK"],
  );
  assert.deepEqual(
    frames[8].messages.map((m) => m[2]),
    [
      "ClientHello",
      "ServerHello, authentication and Finished",
      "Client Finished",
    ],
  );
  assert.deepEqual(
    frames[9].messages.map((m) => m[2]),
    ["GET " + path, "200 OK · HTML"],
  );
  assert.deepEqual(frames[10].messages, []);
});

test("warm DNS skips external lookups but preserves the modeled new connection", () => {
  const warm = journey("warm");
  assert.deepEqual(
    warm.map((f) => f.id),
    ["url", "lookup", "cached", "tcp", "tls", "http", "render"],
  );
  assert.deepEqual(warm[2].messages, [
    ["os", "browser", "Cached A · " + address, "reply"],
  ]);
  assert.deepEqual(warm.slice(3), journey("cold").slice(7));
});

test("NXDOMAIN ends with a negative answer, with zero connections or HTTP requests", () => {
  const trace = journey("missing");
  assert.deepEqual(
    trace.map((frame) => frame.id),
    ["url", "lookup", "recurse", "root", "tld", "absent", "failed"],
  );
  assert.deepEqual(trace.at(-2)?.messages.at(-1), [
    "authority",
    "recursive",
    "NXDOMAIN",
    "error",
  ]);
  assert.deepEqual(trace.at(-1)?.messages, [
    ["recursive", "os", "Return NXDOMAIN", "error"],
    ["os", "browser", "Name resolution failed", "error"],
  ]);
});

test("network bookmarks and assessment prompts are scoped and reproducible", () => {
  assert.deepEqual(recover({ section: "trace", scenario: "warm", step: 5 }), {
    section: "trace",
    scenario: "warm",
    step: 5,
  });
  for (const value of [
    null,
    { section: "trace", scenario: "warm", step: 7 },
    { section: "trace", scenario: "__proto__", step: 0 },
  ])
    assert.deepEqual(recover(value), start);
  for (const scenario of Object.keys(scenarios) as (keyof typeof scenarios)[]) {
    const prompt = dnsPrediction(scenario);
    assert.deepEqual(dnsPrediction(scenario), prompt);
    assert.equal(
      prompt.choices.filter((choice) => choice === prompt.answer).length,
      1,
    );
  }
  assert.equal(
    protection.choices.filter((choice) => choice === protection.answer).length,
    1,
  );
  assert.equal(new Set(recallQuestions.map((q) => q.id)).size, 5);
});
