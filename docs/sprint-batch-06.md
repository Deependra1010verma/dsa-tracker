# CareerOS completion sprint · Batch 06

Choose **Open Demo Workspace** at the loopback preview. Theory Studio has separate Low-Level Design and High-Level Design paths. The subject selector and grouped concept picker support direct navigation. Continue Learning returns to the last selected concept for this workspace in the current browser.

To recreate the preview after a restart, build and start the app with an empty environment and a loopback demo binding.

```sh
npm run build
env -i PATH="$PATH" NODE_ENV=development DSA_DEMO=1 DOTENV_CONFIG_PATH=/dev/null PORT=4190 npm start
```

## Coverage

| Scope | Before | Reviewed and visual | Animated and interactive |
| --- | ---: | ---: | ---: |
| [Low-Level Design and Design Patterns](http://127.0.0.1:4190/#theory/lld) | 0/20 | 20/20 | 2/20 |
| [High-Level Design](http://127.0.0.1:4190/#theory/hld) | 0/25 | 25/25 | 4/25 |
| Whole theory concept map | 150/215 | 195/215 | Six new walkthroughs, 18 chapters |

All 45 objectives have original visual material, an engineering example, a trade-off, a common mistake, Quick Revision and an English interview prompt. The 39 objectives without a dedicated lab use shorter visual explanations. There are zero written-only objectives and 20 planned objectives remain in DevOps and Cloud. [All objective IDs, prerequisites and routes](curriculum-manifest.md#low-level-design)

| Learning path | Exact teaching scope |
| --- | --- |
| LLD fundamentals | Use cases, entity and value identity, relationships and multiplicity, class and sequence views, responsibilities, coupling and cohesion, SOLID, interfaces, dependency inversion, composition, inheritance and testability |
| LLD design patterns | Strategy, Factory Method, Abstract Factory, Builder, Singleton and instance scope, Adapter, Facade, Decorator, Chain of Responsibility, Template Method, Observer, State and Command. Examples compare the pattern with a simpler design and give a condition for choosing one. |
| LLD engineering | Explicit state transitions, typed errors, replay, repository contracts, synchronization, testing seams, bounded scheduling, parking allocation and safe refactoring |
| HLD foundations | Requirements, latency, throughput, availability, sizing, evolvable APIs, data ownership, modular monoliths and services, routing, load balancing, stateless scaling, caches and CDNs |
| HLD correctness and operations | Shards and hotspots, replication and freshness, CAP under partitions, regional failover, queues and pub/sub, streams and offsets, outbox, sagas, timeouts, backoff with jitter, circuit breakers, token buckets, overload, SLOs, telemetry, backups, recovery and access boundaries |
| HLD casework | Feed fan-out, authorized file delivery, notifications and an interactive URL shortener capstone |

Prerequisite and related links connect Java/OOP, Spring, networking, PostgreSQL and Hibernate. The URL shortener points to rollout and operations work in the planned DevOps path. [UML 2.5.1](https://www.omg.org/spec/UML/2.5.1) · [Database constraints](https://www.postgresql.org/docs/17/ddl-constraints.html) · [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html)

## Interactive walkthroughs

| Lab | Learner controls and feedback |
| --- | --- |
| [One Payment System, Many Payment Methods](http://127.0.0.1:4190/#theory/lld/lld:strategy) | Compare a conditional with an injected registry, select card, wallet or voucher, register a voucher fake and substitute approval or decline. Predict the result, then inspect the selected adapter and call count. |
| [Design a Parking Lot](http://127.0.0.1:4190/#theory/lld/lld:reservation) | Compare first fit and smallest compatible bay, switch pricing policies and step through entry, exit and duplicate release. Inspect occupancy, UML-style class and sequence views, and the per-lot lock boundary. |
| [Can Your Server Survive the Traffic?](http://127.0.0.1:4190/#theory/hld/hld:scaling) | Adjust traffic, instance count, cache hit ratio, database capacity and component failures. Predict the bottleneck, then read per-instance admissions, completed work and rejects. |
| [The Cache That Lied](http://127.0.0.1:4190/#theory/hld/hld:invalidation) | Sequence reads, writes, expiration and four simultaneous misses. Compare invalidation and coalescing and inspect the current source and cache versions. |
| [What Happens When a Service Fails?](http://127.0.0.1:4190/#theory/hld/hld:queues) | Rehearse a reservation timeout, lost acknowledgement, duplicate consumer effects, a full queue, exhausted retries and dead-letter repair and replay. A companion trace compares token quota with admission capacity. |
| [Design a URL Shortener](http://127.0.0.1:4190/#theory/hld/hld:hld-interview) | Estimate read/write pressure and storage, compare sequence and random-candidate code allocation under collisions, predict HTTP responses and evaluate authority, cache and abuse boundaries. |

The player reuses seven speeds, seek and skip, keyboard and fullscreen controls, persistent preferences, English and Hinglish captions and optional installed voices. The design paths load the film and experiment only when needed. Quick Revision presents each objective's diagram, key distinction and mistake. Experiments and ordinary playback carry no mastery weight.

## Interview evidence and recovery

The paths reuse the existing authenticated revision contract. The independent LLD case applies a capacity invariant to an equipment loan. The HLD case analyzes a replayed report export. Each path also has four-stage diagram reconstruction and an open-ended design response with a saved self-review rubric. Only the bounded diagram and transfer responses receive objective checks. Written design reasoning is explicitly ungraded.

The new identities are `lld.design-interview@1` and `hld.design-interview@1`. First responses, assistance and answer exposure retain the existing provenance and revision rules. The report and lending answer keys are server-side. Backup v5 accepts both identities and preserves previous records. Readers shipped before these editions can reject backups containing either new identity. [Evidence and recovery contract](theory-progress-recovery.md)

## Verification and limits

Run `node --import tsx scripts/verify-design.ts` with JDK 21 on PATH or selected by `JAVA_HOME`.

- **JDK 21.0.13.1+2-LTS:** 24 fake-payment configurations compared against the browser model with selected adapter checks, 20 parking states checked against Java, six directly asserted edge-case operations and 16 latch-coordinated contests for a last bay. Each contest admits one vehicle and refuses the other regardless of which thread wins. No payment provider is contacted.
- **Deterministic fixtures:** An independent request-at-a-time oracle checks 2,880 traffic combinations. Tests also cover cache hits, stale reads and expiration at three TTLs, twelve queue and deduplication combinations, exact retry waits and token refills, 4,096 unique Base62 round trips, exhausted candidate draws, capacity arithmetic and redirect failure statuses.
- **Application:** All 167 regression tests passed in 31.66 seconds on disposable MongoDB 8.2.6 with zero failures, cancellations or skips. The suite exercised retries and concurrent first-response submission, independent record identities, ungraded feedback and self-review, and mixed v5 restoration with existing DSA, Java and theory data.
- **Browser and build:** The authenticated Chrome suite passed on desktop light and emulated mobile dark. Tested workflows included all six labs, cross-context first responses, protected recovery and continuation. Tested lab regions passed axe. Content validation, lint, TypeScript, the app and standalone theory production builds, and `git diff --check` all passed.

The throughput model holds resource costs constant in a one-second window and rounds hits down. It omits queueing latency and real load skew. The cache trace models one key with serialized writes and a simultaneous cold read burst. Queue outcomes use a deterministic retry offset and one consumer receipt scope. The URL shortener uses 500 bytes per mapping and a 4× peak factor. The estimates exclude indexes, replicas and backups. Redirects and candidates are modeled, and no destinations are opened. Authoritative distributed-system references cover requirements beyond the models. [Cache-aside](https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside) · [Transactional outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html) · [CAP model](https://groups.csail.mit.edu/tds/papers/Lynch/Lifetime_Contributions_Book-2.pdf#page=30)

Production load and failover, real multi-node consistency, voice quality across devices, physical-device accessibility and learner retention remain unmeasured.

## Loading and navigation

Chrome 158.0.8127.109 measured five local runs per subject at 1360 × 900 with cache disabled, 2× CPU slowdown, 50 ms latency and 256 KiB/s. Measurements run from the user action to the first rendered view. Byte counts use gzip level 9, counted once per resource requested at each step.

| Median elapsed time | Low-Level Design | High-Level Design |
| --- | ---: | ---: |
| Catalog card to first visual | 797.8 ms | 800.4 ms |
| Select first lab to Watch & Learn | 797.4 ms | 798.4 ms |
| Watch & Learn to Explore & Experiment | 795.0 ms | 795.2 ms |

Entry to either design path adds **22,772 bytes** including shared assets. The first Watch walkthrough adds **11,291 bytes**, and switching from Watch to Explore adds **5,893 bytes**. The lazy Theory Studio catalog script grew from 10,054 to 10,441 bytes. Login JS grew by one gzip byte to 67,824 bytes. The labs and films load separately.

## Screenshots

[Payment strategy film · desktop](images/sprint-batch-06/payment-watch-desktop.png) · [Parking transitions and UML · mobile](images/sprint-batch-06/parking-mobile.png) · [Traffic builder · desktop](images/sprint-batch-06/traffic-desktop.png) · [Cache expiry · mobile](images/sprint-batch-06/cache-mobile.png) · [Delivery recovery · desktop](images/sprint-batch-06/delivery-desktop.png) · [URL shortener · mobile](images/sprint-batch-06/shortener-mobile.png)

## Batch 07 · DevOps and Cloud and final curriculum integration

> Complete the 20 DevOps and Cloud objectives in the current manifest. Use the Spring order service and its design paths as the delivery story. Cover Git and integration, reproducible builds, CI, promotion, containers and image provenance, cloud networking and configuration, least-privilege identity, storage and compute choices, service discovery and orchestration, probes, rollout strategies, IaC, observability, incident response, restore drills, cost and the delivery interview. Give every objective a visual explanation, a practical example, Quick Revision, an English interview prompt and prerequisites. Use focused labs for source-to-artifact promotion, an unhealthy rollout and rollback, and an isolated restore with measured RTO and RPO. Pin and verify local tools or use deterministic fixtures with clearly stated assumptions. Integrate all 215 objectives into Theory Studio discovery, cross-subject navigation and continuation. Verify the 20 new routes, protected review, mixed backup recovery, desktop and mobile accessibility, and both builds. Use local disposable fixtures with no credentials or deployments.
