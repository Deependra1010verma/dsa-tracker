import assert from "node:assert/strict";
import test from "node:test";
import catalog from "../src/theory/curriculum-index.json";
import {
  pilotRoutes, productionRoutes,
  studioRoutes,
  studioFor,
} from "../src/api/theory/javaPilot";
import { flowChecks } from "../src/api/theory/flowFeedback";
import { stories } from "../src/theory/studio/stories";
import { trials, simulate, excerpt } from "../src/theory/studio/model";

const all = catalog
  .filter((group) => group.area !== "frontend")
  .flatMap((group) => group.concepts.map((row) => row.id));
test("all 225 non-frontend objectives map one-to-one to protected editions", () => {
  const editions = Object.values({ ...pilotRoutes, ...studioRoutes, ...productionRoutes })
    .filter(([, id]) => !id.startsWith("frontend:"))
    .map(([, id]) => id);
  assert.equal(all.length, 225);
  assert.equal(new Set(editions).size, 225);
  assert.deepEqual(editions.sort(), [...all].sort());
});
const hld = all.filter((id) => id.startsWith("hld:"));
const devops = all.filter((id) => id.startsWith("devops:"));
test("HLD and DevOps have distinct initial and changed cases with complete visual cues", () => {
  assert.equal(hld.length, 25);
  assert.equal(devops.length, 20);
  const seen = new Set<string>();
  for (const id of [...hld, ...devops]) {
    const key = studioFor(id)!;
    assert.deepEqual(studioRoutes[key], [
      id.split(":")[0] + "/" + id + "/transfer",
      id,
    ]);
    assert.equal(new Set(stories[key].map((c) => c.name)).size, 5, id);
    for (const { prompt, hints } of Object.values(flowChecks[key])) {
      seen.add(prompt.question);
      for (const group of [prompt.outcomes, prompt.mechanisms, hints])
        assert.equal(new Set(group).size, 3, id);
      assert.ok(!stories[key].some((c) => c.en === prompt.question));
    }
  }
  assert.equal(seen.size, 90);
});
// Row-major expected observations. Some intermediate values intentionally
// differ even when a downstream decision remains unchanged.
const observations: Record<string, string> = {
  "hld:requirements": "Meets|Meets|Meets|Misses",
  "hld:estimation": "Install 3|Install 4|Install 4|Install 7",
  "hld:apis": "Reject currency|id missing|Read id|id missing",
  "hld:ownership": "Grants 1|Oversold|Grants 1|Grants 1",
  "hld:balancing": "A 9 · B 1|A 6 · B 4|Tie|Tie",
  "hld:scaling": "Completed 150|Completed 200|Completed 150|Completed 300",
  "hld:cache": "Leak A|Receipt B|Receipt B|Receipt B",
  "hld:invalidation":
    "Origin reads 0|Origin reads 0|Origin reads 4|Origin reads 1",
  "hld:cdn":
    "Edge returns v1|Origin returns v2|Origin returns v2|Origin returns v2",
  "hld:partitioning": "A 100|A 100|Fits|A 90",
  "hld:replication": "Return v8|Wait or refuse|Return v9|Return v9",
  "hld:multi-region": "paused|paused|paused|Promote",
  "hld:queues": "Effects 1|Effects 2|Effects 1|Effects 1",
  "hld:streaming": "Effects 2|Effects 1|Effects 0|Effects 0",
  "hld:outbox": "Publications 0|Publications 1|Publications 1|Publications 2",
  "hld:sagas": "Close saga|Retry release|Investigate charge|Investigate charge",
  "hld:rate-limit": "Denied 1|Denied 3|Denied 0|Denied 1",
  "hld:overload": "Backlog 0|Backlog 200|Backlog 200|Backlog 400",
  "hld:reliability": "Total bad 6|Total bad 9|Total bad 10|Breach",
  "hld:observability":
    "Unexplained 840|Unexplained 860|Unexplained 80|Unexplained 860",
  "hld:disaster-recovery":
    "Targets met 1|Targets met 0|Targets met 2|Targets met 1",
  "hld:feed": "Writes 1000|Writes 1000|merges 100|merges 900",
  "hld:storage":
    "Publish v1|Hold publication|Hold publication|Hold publication",
  "hld:notifications": "Accepted|Accepted|Delivered|Delivered",
  "hld:hld-interview": "HTTP 404|HTTP 503|HTTP 307|HTTP 503",
  "devops:git": "Duplicate binding|Parses|Parses|Parses",
  "devops:build": "Identical|Distinct|Distinct|Distinct",
  "devops:ci":
    "Deployment skipped|Deployment passed|Deployment skipped|Deployment skipped",
  "devops:deployment": "missing 0|missing 1|missing 1|missing 2",
  "devops:containers": "order-17|Missing|order-17|order-17",
  "devops:image-security": "Rebuild 4|Rebuild 4|Rebuild 2|Rebuild 2",
  "devops:networking": "No connection|No connection|Connected|No connection",
  "devops:config": "Accept|Accept|Accept|Refuse",
  "devops:iam": "Allowed|Denied|Denied|Allowed",
  "devops:storage": "KiB 4|KiB 4|KiB 64|KiB 1024",
  "devops:compute": "Wait 4|Wait 8|Wait 0|Wait 4",
  "devops:orchestration": "Selected 2|Selected 0|Selected 3|Selected 0",
  "devops:probes": "Ready|Unready|Ready|Restarting",
  "devops:release": "Stop at 25%|Stop at 25%|Stop at 5%|Stop at 5%",
  "devops:iac": "delta 1|delta -1|delta 2|delta 0",
  "devops:observability": "insufficient|Below goal|insufficient|Meets goal",
  "devops:incident": "Continue|Continue|Continue|Close under policy",
  "devops:backup": "Pass modeled|Do not promote|Do not promote|Do not promote",
  "devops:cost": "Credits 60|Credits 140|Credits 100|Credits 180",
  "devops:devops-interview": "Return traffic|Contain|Contain|Contain",
};
for (const [subject, ids] of [
  ["HLD", hld],
  ["DevOps", devops],
] as const)
  test(
    subject +
      " experiments match expected decisions for every pair and preserve independent controls",
    () => {
      for (const id of ids) {
        const key = studioFor(id)!;
        const trial = trials[key];
        assert.match(trial.boundary, /^Simulation/);
        assert.deepEqual(
          trial.controls.map((c) => c.length - 1),
          [2, 2],
        );
        const codes = new Set<string>();
        const expected = observations[id].split("|");
        assert.equal(expected.length, 4);
        for (const [i, value] of expected.entries()) {
          const choice = [Math.floor(i / 2), i % 2, 0];
          codes.add(excerpt(key, choice));
          const trace = simulate(key, choice).join(" / ");
          assert.ok(
            trace.includes(value),
            id + " " + choice + " expected " + value + " in " + trace,
          );
        }
        assert.equal(codes.size, 4, id);
      }
    },
  );

test("The receipt example keeps QPS, throughput, storage, latency and budget units separate", () => {
  const dayCalls=864_000, peak=dayCalls/86_400*5;
  const readFraction=.8, bytes=2000;
  const originReads=peak*readFraction*(1-.75);
  assert.equal(peak,50);
  assert.equal(originReads,10);
  assert.equal(peak*bytes*8/1_000_000,.8);
  const writes=dayCalls*2/10;
  assert.equal(writes*bytes/1_000_000_000,.3456);
  assert.equal(writes*bytes*30*3/1_000_000_000,31.104);
  const samples=[...Array(90).fill(10),...Array(10).fill(210)];
  assert.equal(samples.reduce((a,b)=>a+b)/samples.length,30);
  assert.equal(samples[Math.ceil(.95*samples.length)-1],210);
  assert.equal(1_000_000*1/1000,1000);
  assert.equal(30*24*60/1000,43.2);
});
