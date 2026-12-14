// Authenticated projections only. Comparisons are private until submission.
import type { Brief } from "./cases.js";

export const production = {
  dock: {
    path: "Container readiness",
    skill: "devops:probes",
    requires: ["devops:containers", "devops:config", "devops:networking"],
    level: "Intermediate",
    minutes: 20,
    goal: "Decide which lending instances can receive traffic and isolate a runtime configuration fault.",
    initial: {
      title: "Green image, empty desk",
      brief:
        "CI built image D8 and tested a local database. Three independent instances now run on an isolated bridge with a separate database named db. Only a successful readiness probe admits traffic. One synthetic checkout through a ready instance still failed. Separate evidence for each failure.",
      code: `# Dockerfile excerpt
ARG BUILD_PORT=8080
EXPOSE 8080
ENTRYPOINT ["java","-jar","desk.jar"]

# Desk runtime contract
PORT required, bind 0.0.0.0
/live  → event loop responds
/ready → DB ping passes
probe target = instance IP :8080
# No DB runs inside a desk instance`,
      trace: `D8-A PORT missing   exit 64
D8-B PORT=8080 DB_HOST=localhost
  live 200   ready 503
  connect 127.0.0.1:5432 refused
D8-C PORT=8080 DB_HOST=db
  live 200   ready 200
  req q6 POST /loans 500
  q6 SQLSTATE 42703 column hours missing`,
      probe: ["Instances passing liveness", "Instances admitted by readiness"],
      expected: [2, 1],
      hint: "Make one row per instance. A build argument, an open socket and a working schema answer different questions.",
      explanation:
        "A exits before binding. EXPOSE documents a port and ARG is a build input. Neither supplies this runtime variable. B reaches its own loopback instead of the database on the bridge. C passes a shallow ping but the query needs a missing column. Stop promotion and verify the actual migration target before changing the schema.",
      alternative:
        "Inject validated PORT and db service DNS on the shared network. Gate promotion on a compatible schema and a disposable end-to-end smoke test. A cheap capability check can protect routing, but putting every remote dependency into liveness risks a restart storm.",
      verify:
        "Pin the tested artifact by digest. With constant bytes, remove PORT, change the listener to 9090 without moving the probe, then restore 8080. Check exit, reachability, DB ping and a real contract query separately. Restore the prior compatible release only after checking stored data.",
      reflection:
        "What would falsify the network diagnosis for B? Why might every instance be live during a customer outage?",
    },
    return: {
      title: "Receipts disappear on replacement",
      brief:
        "Two accepted receipts were flushed to /desk/data. The desk uses only its writable container layer. A restart keeps the same container. A replacement deletes it and creates a fresh one from the original empty image. Compare that with reattaching the same retained volume at the data path.",
      code: `writePath=/desk/data
imageRecords=0
# optional named volume
desk-store:/desk/data`,
      trace: `09:00 append K7, K8 · flush OK
09:01 restart same container
09:02 remove container, create replacement
09:03 inspect replacement before new writes`,
      probe: [
        "Receipts after replacement without a mount",
        "Receipts with the retained volume used from the start",
      ],
      expected: [0, 2],
      hint: "Draw a boundary around the data that survives removal of the writable layer.",
      explanation:
        "Restart retains this layer. Removal discards it. Recreating the container cannot recover receipts that existed only there. A volume mounted before both writes and reattached intact survives this specific failure.",
      alternative:
        "An external database can enforce shared uniqueness across workers. A local volume still depends on its host and cannot replace backups or coordinated access.",
      verify:
        "Test restart, replacement and reattachment separately. Inspect the actual mount and data path. Refuse traffic on an unexpected empty store and rehearse restoring a separate copy.",
      reflection:
        "How would you detect missing history before a retry creates a second effect?",
    },
    assignment:
      "Make a runtime matrix for the lending change in a local editor. Record the artifact hash, environment diff, exit code, probe result and one request. Docker is optional. Use a local function for each check if no engine is available.",
    starter: `# Model with synthetic inputs only
image D8 | required PORT | DB_HOST | schema version
A: missing, db, v2
B: 8080, localhost, v2
C: 8080, db, v1
Control: 8080, db, v2
# Add a case that binds 9090 while the target stays 8080.`,
  },
  rollout: {
    path: "Release compatibility",
    skill: "devops:release",
    requires: ["devops:git", "devops:ci", "db:transactions", "hld:apis"],
    level: "Advanced",
    minutes: 25,
    goal: "Review two branches and locate the last safe rollback point for a duration migration.",
    initial: {
      title: "The release that cannot roll back",
      brief:
        "The merged renewal service must serve old and new readers throughout a rolling upgrade. The old reader accepts only non-null whole days. The new reader prefers hours. Writes are inserts. Identify the first phase where restoring only the old binary strands a row and write a decision record.",
      code: `# Branch A · expand
ALTER TABLE terms ADD COLUMN hours int;
ALTER TABLE terms ALTER COLUMN days DROP NOT NULL;
readNew = COALESCE(hours, days * 24)

# Branch B · writer
if (supportsHours) write(null, durationHours)
else write(wholeDays, null)
# A enables supportsHours. Base keeps it off.`,
      trace: `CI   A with old writer PASS
     B with flag off PASS
     text merge clean · compile PASS
     mixed reader test SKIPPED
P1   row L1 days=2
P2   expand, backfill L1 hours=48
P3   merged insert L2 hours=36
P4   old reader requests both rows`,
      probe: [
        "First unsafe phase number for binary-only rollback",
        "Rows the old reader can serve at P4",
      ],
      expected: [3, 1],
      hint: "A nullable column and an old application that requires a value are different contracts. Follow one non-day duration.",
      explanation:
        "The expansion and backfill preserve L1. P3 persists an interval the day-only reader cannot represent. The failure already exists before the P4 read. Freeze incompatible writes, keep a compatible hours reader, audit affected records and reconcile them under an explicit policy. Rounding 36 hours changes the agreement.",
      alternative:
        "Expand first, dual-write exact multiples of 24 and check both readers. Keep fractional-day writes gated until old readers and the rollback window retire. Alternatively retain an hours-aware rescue release. Contract only after verification. Schema locks and backfill load need their own budget.",
      verify:
        "Run both branch contracts and a mixed-version test on the merge. Try 24, 36 and 48 hours. Test the old binary against a copy after every phase. Verify backfill parity and block unsafe rollback before sending traffic.",
      reflection:
        "Which release can still read every row? Name the owner, stopping condition and recovery evidence for your decision.",
    },
    return: {
      title: "Yesterday’s cached client",
      brief:
        "A cached UI accepts only a numeric days property. A new UI accepts only numeric hours. Both reject missing values. Two API replicas return different shapes. Test every UI against every replica once for a 48-hour term.",
      code: `v1 → {"days":2}
v2 → {"hours":48}
bridge → {"days":2,"hours":48}
# clients ignore unknown fields`,
      trace: `GET /term → four HTTP 200 responses
old UI still in browser cache
no duration conversion in either UI`,
      probe: [
        "Failing UI and replica pairs in the mixed fleet",
        "Failing pairs if both replicas serve the bridge",
      ],
      expected: [2, 0],
      hint: "Draw a two-by-two matrix and check the required property in each cell.",
      explanation:
        "Each UI breaks against the opposite shape even though transport succeeds. Both can consume an additive response for this representable duration. First deploy compatibility everywhere, then ship the new client.",
      alternative:
        "Version the endpoint and retain the old contract until clients migrate. A forced refresh cannot guarantee every old tab has gone away. Do not manufacture exact days for a 36-hour loan.",
      verify:
        "Keep old and new client parsers in CI. Assert displayed duration, count parser errors by bundle version and test a cached client through rollback.",
      reflection:
        "What retirement evidence would justify dropping the old property?",
    },
    assignment:
      "Recreate the two branches in an isolated repository. Commit an architecture decision record (ADR) alongside a failing mixed-reader regression. Compare an additive writer with a forward repair. Document the last reversible phase.",
    starter: `CREATE TABLE terms(id int PRIMARY KEY, days int NOT NULL);
INSERT INTO terms VALUES (1,2);
-- Apply A then backfill from days. Exercise B.
-- Legacy contract fails if any days value is null.
ADR: context / choice / rejected option / invariant
Gate: version matrix / stop signal / recovery owner
Record affected IDs before any repair.`,
  },
  relay: {
    path: "Reliable messaging",
    skill: "hld:outbox",
    requires: [
      "db:transactions",
      "hld:queues",
      "db:replication",
      "spring:idempotency",
    ],
    level: "Advanced",
    minutes: 25,
    goal: "Follow one committed loan through a lost acknowledgement, producer replay and a lagging read.",
    initial: {
      title: "One loan, two publications",
      brief:
        "Blue owns request K7. The primary commits one loan and outbox event E9 atomically. A relay republishes unsent events after a lost broker confirm. The broker redelivers an unacknowledged delivery once after a consumer crash. Count across both publications. The consumer owns a separate local database.",
      code: `relay: publish(event); waitConfirm(); markSent()
consumer:
  BEGIN
  if claim(consumer, eventId): creditOnce()
  COMMIT
  ack(delivery)
# unique claim and credit share a transaction
# replica applies primary commits asynchronously`,
      trace: `t1 primary v8 commits Blue/K7 + E9
   reply lost · replica still v7 (no K7)
t2 broker accepts E9 as D1 · confirm lost
t3 consumer commits D1 then crashes before ack
t4 D1 redelivered, processed and acknowledged
t5 relay retries E9 as D2 · confirmed
t6 D2 processed and acknowledged
t7 replica applies v8`,
      probe: [
        "Consumer invocations through t6",
        "Durable credits for this consumer through t6",
      ],
      expected: [3, 1],
      hint: "Track stable event identity separately from broker deliveries. Mark which commits survive the crash.",
      explanation:
        "The outbox saves the publishing intent with the loan. Publication and credit are separate commits. D1 arrives twice and D2 once. Only the first claim wins. A replica miss before t7 cannot disprove the primary commit. Reconcile against the primary by authenticated owner and key, comparing the payload before replay.",
      alternative:
        "If acknowledgement comes first and the worker crashes before committing, that delivery may be lost. A second publication can mask the error. Keep claims for the replay horizon. An external credit service needs its own idempotent contract. For read-after-write, wait for a known applied version or use a fresh primary read, accepting more latency or unavailability.",
      verify:
        "Inject a crash on both sides of the consumer commit. Repeat with a successful publisher confirm so no second publication rescues early acknowledgement. Check loan, outbox, inbox and credit separately. Race two workers and verify the unique claim. Preserve event identity on manual replay.",
      reflection:
        "Which facts are known to the client at t2? What if the primary fails before replication and an older replica is promoted?",
    },
    return: {
      title: "An older event reopens a loan",
      brief:
        "Events now carry complete snapshots of one loan with strictly increasing owner-assigned versions. A consumer receives distinct events out of order. The projection starts at version 4. Both event IDs are unique. Compare last arrival with atomic version checks.",
      code: `onEvent(e):
  if claim(e.id):
    replaceProjection(e.version, e.state)
# alternate: replace only if stored.version < e.version`,
      trace: `E6  v6  RETURNED
E5  v5  ON_LOAN
E6  v6  duplicate
E7  malformed → 3 failed attempts → quarantine`,
      probe: [
        "Final version with claim and unconditional replace",
        "Final version with an atomic newer-only update",
      ],
      expected: [5, 6],
      hint: "Which event has a different ID but represents an older fact?",
      explanation:
        "Identity removes the repeated E6. It cannot reject E5. An atomic newer-only predicate preserves v6 for these complete snapshots. A malformed event stays outside the projection. Preserve its identity, failure reason and replay history in quarantine.",
      alternative:
        "With deltas, skipping a missing version may lose information. Buffer gaps with a bound or rebuild from the authoritative log. Partitioning by loan can help ordering but does not repair every replay path.",
      verify:
        "Run both orders plus duplicates. Fail processing before committing a claim. Bound poison retries, alert on quarantine age and verify an authorized corrected replay against the current version.",
      reflection:
        "How would two independent version issuers invalidate the predicate?",
    },
    assignment:
      "In two local stores, model an owner transaction and a consumer transaction. Use a list for broker deliveries. Stop the relay before marking sent and stop the worker on each side of acknowledgement. Draw the primary and replica views in your decision note.",
    starter: `producer: UNIQUE(member, request_key), outbox(event_id PK)
consumer: PRIMARY KEY(subscription, event_id)
deliveries = [D1:E9, D1:E9, D2:E9]
compare ack → crash with commit → crash
observe primary v8 / replica v7 then v8
repeat K7 with changed payload and with another owner`,
  },
  surge: {
    path: "Service reliability",
    skill: "net:timeouts",
    requires: ["net:http", "hld:overload", "hld:observability"],
    level: "Advanced",
    minutes: 20,
    goal: "Bound a retry cascade and decide what the desk can safely show during an outage.",
    initial: {
      title: "Twenty searches fill the pool",
      brief:
        "Twenty read-only searches start together. Every catalog attempt times out in 100 ms. A gateway makes two total service attempts. Each starts a fresh three-attempt catalog policy. The current system has no shared deadline. For the proposed single retry owner only, include the fixed jitter samples and require a full attempt to fit.",
      code: `current: gateway ×2 → desk ×3 → catalog
proposal: desk only, max 3 attempts
budget = 350 ms per search
wait after failure n = sample from
[0, min(200, 50 × 2^(n−1))] ms
samples: 40 ms then 90 ms
# no other overhead`,
      trace: `trace Q4 spans  G1 [C1 C2 C3] G2 [C4 C5 C6]
20/20 searches failed · p50=p95=600ms
desk busy 20/20 · DB writes 0
catalog response unknown after each timeout`,
      probe: [
        "Total catalog attempts under current policy",
        "Total with proposed deadline and supplied waits",
      ],
      expected: [120, 40],
      hint: "Write the end time of each proposed attempt. Multiply attempts, including the original, across the current layers.",
      explanation:
        "Six calls per search occupy the current path for 600 ms. Under one owner the first ends at 100 and the second at 240. The next would end at 430, beyond the budget. Stop before spending that wait. The trace establishes amplification, not why the catalog was slow.",
      alternative:
        "Use a shared retry quota or fail fast under saturation. Independent jitter spreads attempts but gives no success guarantee. Cancel downstream work where supported. A timeout does not undo a write. Retry a command only under a verified replay contract with the same owner, key and payload.",
      verify:
        "Use a fake clock. Test exact fit, one millisecond short, immediate success and a permanent validation error. Track calls per logical search, timeouts, queue age and late completions. Compare tail latency and success under the same offered load.",
      reflection:
        "What evidence would distinguish dependency saturation from a network delay? Which failures should skip retries?",
    },
    return: {
      title: "A probe competes with customer traffic",
      brief:
        "A circuit opens after two earlier failures. Ten independent read requests arrive during the open interval. At expiry five arrive simultaneously. One atomic half-open permit is available, and the trial completes after all five have sought admission. No queue or retries. The sixteenth request arrives after the trial succeeds.",
      code: `OPEN → reject
HALF_OPEN → admit one probe, shed others
probe success → CLOSED
CLOSED → forward
# optional fallback: labeled cached titles only`,
      trace: `0–9s   open       10 arrivals
10s    half-open   5 arrivals
11s    probe succeeds
12s    closed      1 arrival`,
      probe: [
        "Total calls forwarded including the probe",
        "Requests shed before reaching the dependency",
      ],
      expected: [2, 14],
      hint: "Allocate the one permit before the trial result is known. Count the final arrival separately.",
      explanation:
        "Ten are blocked while open and four lose admission during the probe. One trial and one later call reach the dependency. This bounds load by rejecting work, even if recovery happened earlier.",
      alternative:
        "A small bounded queue can absorb a short burst but consumes wait budget. Give upstream callers a backpressure signal. A labeled stale title can be acceptable for browsing. Never invent availability or an accepted loan. Per-instance breakers may probe simultaneously.",
      verify:
        "Race five callers for a single permit, repeat with a failed trial and verify reopening. Record rejected calls separately from downstream failures. Bound queues and reject expired work before dispatch.",
      reflection:
        "How would you detect a breaker that keeps a healthy service isolated?",
    },
    assignment:
      "Build a virtual-clock test outside CareerOS. Compare nested and single-owner retries, fixed and varied waits, then add a bounded admission policy. Defend an operation-specific fallback with a metric that could show it is harmful.",
    starter: `attempt cost = 100 ms
for each wait in [0, 40, 90]:
  if elapsed + wait + cost > deadline: stop
  advance virtual time and record a call
# Compare deadlines 429 and 430.
# Inject a validation failure and a late success.`,
  },
} satisfies Record<string, Brief>;

// Each column is a snapshot at the end of the named step, under the stated failure model.
export const paths = {
  rollout: {
    lanes: ["Database", "Old binary", "Release decision"],
    frames: [
      ["P1 · Original", "L1 = 2 days", "Reads L1", "Baseline"],
      ["P2 · Expanded", "L1 = 2 days / 48 h", "Reads L1", "Can revert code"],
      [
        "P3 · First write",
        "L2 = 36 h only",
        "Cannot express L2",
        "Stop incompatible writes",
      ],
      [
        "P4 · Recovery",
        "Preserve L1 and L2",
        "Keep off traffic",
        "Serve with compatible reader",
      ],
    ],
  },
  relay: {
    lanes: ["Primary / replica", "Broker", "Consumer"],
    frames: [
      ["t1 · Lost reply", "v8 / v7", "No delivery yet", "0 credits"],
      ["t2 · Confirm lost", "v8 / v7", "D1 accepted", "0 credits"],
      [
        "t3 · Worker crash",
        "v8 / v7",
        "D1 unacknowledged",
        "1 credit · E9 claimed",
      ],
      ["t4 · Redelivery", "v8 / v7", "D1 acknowledged", "1 credit · duplicate"],
      ["t5 · Relay retry", "v8 / v7", "D2 confirmed", "1 credit"],
      [
        "t6 · Second delivery",
        "v8 / v7",
        "D2 acknowledged",
        "1 credit · duplicate",
      ],
      ["t7 · Caught up", "v8 / v8", "No outstanding work", "1 credit"],
    ],
  },
} as const;
