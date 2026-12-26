# Hibernate workspace · 49L.2.1

## Cross-layer verification · 49L.2.4

[Spring operations](spring-execution.md) adds HTTP contention tests that wait for two PostgreSQL backends and then compare response pairs and committed state. These are JDBC variants. The [closure report](backend-closure.md) separates sampled learner sessions from trusted lifecycle, batch, L2 and query-strategy fixtures. The [execution inventory](hibernate-execution-coverage.json) preserves the original 47 contracts and links these tests separately.

## Start locally

Use the [private Java setup](java-execution.md#start-a-private-local-session) and [PostgreSQL image](sql-execution.md#local-setup). Keep MongoDB on loopback and keep the signing key private and stable. Start Docker Desktop yourself. Build the extension once from the checkout.

```sh
. "$HOME/.careeros-java-local"
export CAREER_IMAGE
node scripts/java-worker/hibernate-image.mjs
npm run build
```

Set `CAREER_ORM_IMAGE` in the same private environment file to the full printed image ID. Retain `CAREER_PG_IMAGE`. The tested ORM image was `sha256:8df6c836a4ab1902ff23c8d1f319022b8af8ae82327d380d8751b85df3556df5`. Use your own verified local ID. Run **npm run start:java** for the app. An unavailable worker leaves reading and drafting usable. No learner database setup is needed.

The image builder accepts an optional Maven repository directory. It verifies SHA-256 against [the dependency lock](../scripts/java-worker/hibernate-dependencies.json), fetching missing artifacts from Maven Central only during preparation. The standalone Java 21 fixture uses Jakarta Persistence 3.1, Hibernate ORM and JCache 6.6.15.Final, HikariCP 6.3.3, pgjdbc 42.7.7, PostgreSQL 17.12 and JUnit Jupiter 5.12.2. Only the shared-cache task enables Caffeine. Spring Boot 3.5.8 manages dependencies through its own BOM. The standalone bootstrap explicitly registers entities and validates prebuilt DDL. It supplies no Spring proxies, repository generation, HTTP server or managed transaction annotations.

## Practice

1. Open Learn → Hibernate → N+1 → debugging. Read the relationship and seed disclosure. Predict reads, pending changes and committed rows before submitting the faulty version.
2. Edit Main.java and model files. Run Checks.java for practice, run the sample, then submit. Inspect SQL and compare the previous result. The history keeps compiler messages, saved files and source comparisons. A sample or custom test alone cannot pass a protected task.
3. For the receipt project, start with Java validation and SQL uniqueness in Project Studio. Implement a repository operation and a service boundary for two callers, then check one committed receipt, one dispatch, replay and amount conflicts. Defend the isolation choice, retry boundary and response after a lost acknowledgement. Try the stock race separately.
4. A receipt-import pass opens restart handling. A reconciliation pass opens outstanding balances. Unassisted changed passes open separate payment-history and fulfillment tasks after seven days. Return through the original task and its change action. Signed receipts distinguish compilation, sample execution, assisted repairs, unassisted submissions, reduced reads after a budget failure, transfer and delayed passes. Self-review answers stay separate. Lack of recorded help cannot establish authorship.

[Desktop editor](images/batch-49l21/desktop.png) · [Failed read budget](images/batch-49l21/failure.png) · [Corrected SQL](images/batch-49l21/success.png) · [Tablet](images/batch-49l21/tablet.png) · [Mobile](images/batch-49l21/mobile.png)

## Isolation and evidence

The local ExecutionProvider serializes persistence work and forks a short-lived process with image IDs, PATH and HOME. The Docker CLI, Unix socket context, namespace sharing, PostgreSQL statistics and fixed Java bootstrap are local adapter dependencies. A remote provider would need equivalent isolation, signed version identity, cancellation and independent observation. Hosted and demo execution stay disabled.

Each dataset starts a separate PostgreSQL container without external networking. A non-root JVM shares its loopback network only. Neither gets application files, a host mount or a Docker socket. A random SCRAM login has limited connections, table DML and sequence access. The admin bridge runs outside the learner JVM. No build scripts, annotation processing or learner downloads run. Both containers have read-only roots, no capabilities, one CPU and 64 processes each. Java has 320 MiB, 128 MiB heap, 32 MiB work space, 6 s compilation and 9 s execution. PostgreSQL has 384 MiB, 160 MiB data and 8 MiB temporary storage, with a 32 s outer limit. Java output is capped at 16 KiB combined, with individual saved streams and SQL summaries capped at 4,096 characters each.

The verifier derives expected state in a rolled-back transaction, resets the identity sequence and compares complete committed table summaries after the JVM exits. It checks the returned value and applicable read bounds, mutation categories, rollback or row locks. Only public sample output is returned. SQL comes from pg_stat_statements, grouped by normalized statement and filtered to application tables. The display includes up to five query shapes and three rows per table. Counts can include bootstrap transactions. Failed statements may be absent. These measurements do not reconstruct a chronological event stream. Lifecycle diagrams and predictions are teaching aids.

For three receipts and four dispatches the lazy baseline made one root read and three child reads. The corrected SQL included `from receipts r1_0 left join dispatches j1_0 on r1_0.ref=j1_0.ref and r1_0.tenant=j1_0.tenant`. One read returned four rows and the same three parent counts. The separate larger fixture measured 101 reads versus one fetch join or one aggregate projection. A join can multiply rows. Compare payload size and pagination before choosing it.

## Verification and limits

The [inventory](hibernate-execution-coverage.json) maps all 104 identities. There are 18 implementations, 18 paired repairs sharing the same underlying invariants and 11 additions. The remaining 48 concept checks, 16 interviews and four engineering questions keep their original evidence rules. The 18 authored examples are demonstrations.

Run `node tests/hibernate-browser.mjs` against a disposable Mongo replica using `DSA_TEST_MONGO_PORT` and the two pinned images. Use `H_UI=1` with `DSA_AXE_PATH` pointing to axe-core for the browser journey, or `H_RECOVERY=1` for a separate restore. The test generates synthetic credentials. The sweep and targeted reruns accepted 47 references and rejected 42 wrong answers and five runtime failures. A different outer join passed. Hidden-only failure, cancellation, subsequent worker start, time limit, unavailable image configuration, scoped restore and both synthetic day-eight gates were checked.

Local wall times under mixed test load were 743 and 692 ms to initialize two fresh schemas, 831 and 794 ms including disposal. Across two browser passes the editor opened in 1.31–1.33 s initially and 0.81–1.32 s on subsequent contexts. Compilation took 1.55–3.09 s, JUnit 2.84–5.33 s and the sample 2.58–4.12 s including provisioning. A mobile offline draft diverged from a desktop save and recovered by explicit choice. Median accepted submission was 7.44 s across 47 tasks, range 5.40–17.54 s. Sampled cgroup peaks reached at least 93 MiB Java and 76 MiB PostgreSQL. Docker reported 716 MB and 669 MB image sizes before shared-layer accounting. No persistent learner service is started at login.

The checks verify observable outcomes. They cannot certify exact API usage, memory-efficient clearing, genuine thread overlap, JDBC wire batches, cache hits, design quality or resistance to deliberate imitation. Barriers coordinate the authored examples. Stronger independent session instrumentation, runtime lifecycle timelines, exhaustive strategy comparisons, inheritance and richer association modeling, and separate incident, change and retention variants for every added domain remain open. Cross-node coherence and production durability remain outside this local exercise. The shared notebook quota remains in force. Export before running out of history space.

