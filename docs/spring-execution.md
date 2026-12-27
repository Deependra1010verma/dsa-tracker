# Spring Boot workspace · 49L.2.2–49L.2.4

## Local setup

Start Docker Desktop locally when execution is needed. Follow the [private Java setup](java-execution.md#start-a-private-local-session) and [PostgreSQL setup](sql-execution.md#local-setup). Retain the loopback MongoDB URL, login, signing key and existing image settings. From the checkout run the following once.

```sh
. "$HOME/.careeros-java-local"
export CAREER_IMAGE
node scripts/java-worker/hibernate-image.mjs --spring
npm run build
```

Set `CAREER_BOOT_IMAGE` in the same private file to the complete local ID printed by the builder. Run **npm run start:java** for subsequent sessions. This verification used `sha256:c29e76eb45a30c19137b13ac710c3a34748fa0ea83b6c227e2e8e0f92323e41e`. Use your own verified ID. No additional server or permanent exercise database needs starting.

The builder also accepts a Maven repository directory before `--spring`. It verifies the [81 locked JARs](../scripts/java-worker/spring-dependencies.json), using Maven Central for missing files during image preparation only. All 81 hashes matched artifacts from the trusted [fixture build](../scripts/spring-verification/pom.xml). The image extends the pinned Java 21 and JUnit 5.12.2 environment with Boot 3.5.8, Spring Framework 6.2.14, Tomcat 10.1.49, Hibernate 6.6.36.Final and PostgreSQL JDBC 42.7.8. Only the JUnit runner loads the pinned Mockito agent. The separate Hibernate workspace stays on 6.6.15.Final. Boot handles component scanning, MVC, Spring Data, proxies, binding and validation. The exercise schema is provisioned externally and validated at startup.

## Learning journey

- Start in Learn → Spring Boot. Follow the course prerequisites from startup and injection through HTTP, transactions, repositories and testing. The existing walkthrough is a model. SQL counts, committed rows and HTTP responses in the editor come from execution.
- Try **Transactions → Debugging → Run Spring Boot**. Predict whether a rejected order will change the balance. Read the public API contract and seed, then open the API client. Change the quantity to 13 and send. Compare the response and committed rows before submitting. Fix the service boundary, resubmit and open Interview and revision.
- Each send starts a fresh project. Choose an example to replay earlier calls when it depends on previously created data. Turn replay off for a single request. Edit a relative `/api` path, body, test owner or If-Match revision. Recent requests come from saved run history. No external destination or arbitrary header is accepted.
- Edit `api/Checks.java` for JUnit and MockMvc. Include a positive result, negative case and boundary. Inject the repository or JdbcTemplate for durable state checks. Prefer a test double for an external dependency. Selected edited tests also run on a public defective starter. A failure there can reflect setup differences. Test output and authored-test counts are practice signals only.
- In Project Studio, connect Java validation, SQL uniqueness and Hibernate mapping to receipt creation. Implement owner-scoped retrieval, paging, replay and conflict, versioned edit and cancellation, dispatch rollback and reconciliation. The exercise uses globally unique IDs and a compact entries/events schema. Explain how tenant-scoped IDs, concurrent requests and durable delivery history would change the design.
- Pass pagination to open active-product search and then delayed library reservations. Pass the receipt capstone to open inventory reservation and then delayed subscription cancellation. Each delayed task requires a signed unassisted changed pass at least seven days earlier. Reopen the original task and use its change action. Synthetic eligibility tests do not establish actual retention.

[Desktop client](images/batch-49l22/desktop-client.png) · [Failure](images/batch-49l22/desktop-failure.png) · [Correction](images/batch-49l22/desktop-passed.png) · [Tablet](images/batch-49l22/tablet-client.png) · [Mobile client](images/batch-49l22/mobile-client.png) · [Mobile correction](images/batch-49l22/mobile-passed.png)

## Observations and trust

The transaction exercise returned HTTP 409 both before and after repair. PostgreSQL recorded `update entries set amount=amount-$1 where id=$2` touching one row. In the defective implementation the update survived. In the repair PostgreSQL recorded a rollback and the initial amount of 30 survived. A separate receipt replay returned HTTP 200 for the created receipt and one lookup by ID, with the pending dispatch still present. The N+1 starter exceeded its two-read limit. Corrected collection fetching passed on both datasets.

The gateway uses a fixed Docker exec bridge to the assigned network namespace on loopback port 8080. The application shares only the network namespace of its disposable PostgreSQL 17.12 peer. There are no published ports, external networking, host mounts, learner build scripts or per-run downloads. The synthetic owner and practice bearer are classroom fixtures. The audit and capstone examples expose a test principal. They provide no production authentication guarantees.

A trusted process sends HTTP outside the learner JVM and checks status, selected headers, parsed JSON, ordered lists, committed rows and applicable rollback and SQL budgets. The grader computes expected changes using a separate database login and rolls them back before the request. Only the assigned dataset is present. The protected run starts another application and database. Its logs, expected values and response are withheld. Application logs and learner JUnit output are untrusted. PostgreSQL statement statistics group normalized queries and may omit failed statements. The request path inside the JVM is illustrative. Behavior checks cannot establish the exact annotations used, transaction proxy topology, secure design, test authorship or independent competence.

The provider serializes Boot jobs per API process. Each run ends after the last response, error or cancellation. The read-only, non-root JVM container has one CPU, 512 MiB memory, a 256 MiB heap, 32 MiB temporary working storage and 96 processes. Compilation is limited to 7 s and Java to 19 s, with a 27 s outer limit. The database has one CPU, 384 MiB memory, 160 MiB data and an independent expiry. The gateway allows 17.5 s including first startup and 3.5 s for later responses. JVM output is bounded to 32 KiB, HTTP to 24,000 bytes and individual saved outputs to 4,096 characters. A local Docker Unix socket, Linux seccomp, image IDs, fixed bridge and PostgreSQL statistics are adapter dependencies. A cloud implementation would need equivalent isolation, cancellation and independent observations.

## Coverage and reproducibility

[Inventory of 247 questions and 30 objectives](spring-execution-coverage.json) · [Reference fixture evidence](spring-coverage.json)

Learner execution increased from zero to 56 contracts across 18 objectives. Twenty-four implementation briefs have paired repairs sharing the same behavioral checks. Four additional repairs cover N+1, lazy access, recursive serialization and duplicate translation. Four more contracts implement two independent changes and two delayed tasks. These are related executable variants of existing questions. Original written answers, interview judgments and concept assessments keep their own rules.

Use a disposable local replica and set `DSA_TEST_MONGO_PORT`, `DSA_AXE_PATH` and the two pinned Boot and PostgreSQL image variables. Run `node tests/spring-execution.mjs`. The groups `fundamentals`, `database`, `incidents`, `browser`, `restore` and `replay` can run separately. Each group uses an isolated synthetic workspace to respect the shared history quota. The suite exercises the authenticated API. `npm run content:check` verifies the machine-readable inventory.

Across the sweep and targeted reruns, 56 correct submissions passed and 56 faulty submissions failed, including 50 observed mismatches and six startup/runtime failures. Timings are local wall times under mixed regression load. The median protected pass took 11.13 s, range 6.14–24.59 s. The median faulty submission took 5.92 s. A desktop repair measured 3.22 s through compilation and socket readiness, followed by an 82 ms HTTP response. A later request on an initialized service took 13 ms. The Boot and PostgreSQL images reported 784 MB and 669 MB before layer sharing. Sampled peak counters reached at least 183 MiB for Java and 78 MiB for PostgreSQL. Image and worker readiness checks run on workspace entry. No execution request was observed before opening the editor.

One edited test run measured 2.063 s for compilation and 4.887 s for MockMvc. Database initialization took 1.912 s cold and 2.684 s on repeat under load. Including disposal, those cycles took 2.06 s and 3.413 s. Both began with four rows despite a deletion in the first. Editor arrival took 1.31–1.83 s initially and 0.81–1.84 s in subsequent contexts. Importing the Boot registry after the common execution contract took 9.88 ms in a clean Node process. This measures incremental module loading only. A whole-app startup comparison remains open. After the browser runs and all 228 earlier contracts, Docker listed zero matching Java or PostgreSQL exercise containers.

## Advanced practice · 49L.2.3

After building the base Boot image above, export its verified ID as `CAREER_BOOT_IMAGE`. Run `node scripts/java-worker/operations-image.mjs` once. An optional first argument points to a Maven repository containing the reference fixture dependencies. The builder verifies [122 additional artifacts](../scripts/java-worker/operations-dependencies.json), compiles the trusted broker fixture and selects the Linux Redis binary for the image architecture. Set `CAREER_BOOT_IMAGE` in your private launcher settings to the **new** full ID. Keep the existing Java, PostgreSQL and Hibernate settings. Rebuild CareerOS and restart the same launcher. The earlier image still supports the original Boot workspaces. Operations labs check for the extension and leave the editor available when it is absent.

The [execution inventory](spring-execution-coverage.json) maps all 29 advanced families, prerequisites, implementation and repair questions, reference tests, measured behavior, follow-ups and limitations. The 12 previously uncovered objectives each have learner code. The 56 original contracts plus 58 paired assignments and 10 transfer or recall tasks give 124 Spring contracts across 30 objectives and 352 total. Titles preserve the original written question. Each runnable assignment specifies the narrower behavior it measures.

### Investigate a production symptom

Open Spring → Cache → Prevent stale tenant reads → Repair. Predict the amount after a write. Submit the starter and compare the cold read, warm read, write and final response. Open **Investigate a failure**. State why the database and HTTP result disagree, repair the invalidation boundary and repeat. Use **Interview and revision** to defend the remaining race. For the Redis version, inspect the independently read value and remaining milliseconds. `$-1` indicates a missing key and `-2` indicates no remaining TTL because the key is absent.

In Project Studio open the final receipt milestone. First authorize receipt dispatch and retry it, then race two edits against one revision. Publish a receipt event and consume duplicate deliveries. Explain the crash window between the durable business effect and the offset commit. Each lab starts from a fresh synthetic store. The ownership and dispatch exercise connects real Spring Security, MVC, a transactional service path and PostgreSQL. Kafka publication and duplicate processing use separate services with their own databases.

| Exercise | Runtime evidence | Limits |
| --- | --- | --- |
| Access | Spring Security 6.5.7, Basic test accounts, BCrypt, role and method checks, session cookies, logout, CSRF, synthetic origins and signed local JWTs. The gateway varies credentials and checks status, headers, bodies and state. | No external OIDC, provider key rotation or revocation service. Basic identities and generated signing material are classroom fixtures. JWT MockMvc tests inject a synthetic principal. |
| Cache | Spring caching and Redis cache-aside. Database read budgets distinguish first, repeated and post-write reads. A trusted peer inspects the team-a key and TTL. | No proof of a particular eviction callback, multi-node coherence, Hibernate L2 hits or stampede prevention. |
| Delivery | Kafka 3.9.1 KRaft with two partitions per topic. A separate consumer inspects partition zero on dispatch and dead. Duplicate records have distinct offsets. PostgreSQL reveals duplicate business effects. | Record observation does not prove the consumer group committed an offset or that a crash is recoverable. The starter outbox models a successful send and replay without relay recovery. |
| Contention | The grader holds a table lock, issues two requests, requires distinct waiting PostgreSQL backends, releases the lock and checks both outcomes and committed rows. | Observable overlap cannot prove an exact locking implementation. The JDBC variants supplement the Hibernate labs. |
| Operations | Isolated HTTP fixture counts calls, delays replies and returns controlled 503s. ThreadPoolTaskExecutor, futures, Hikari, Actuator and Micrometer run in the app. | Circuit reset uses an explicit probe. Admission, counter values, logs and pool counts are application reports. Imports, latency samples and deployment versions are controlled scenarios. |

The five new independent chains start with method access, Redis, duplicate delivery, competing edits and retry budgeting. Each separate changed pass must be unassisted to unlock its delayed task after seven days. Guided repairs, authored tests and subjective interview defense remain distinct. Backdating synthetic evidence verifies scheduling only.

### Provider and isolation

The extended image adds a fixed classpath per exercise. A peer starts only for Redis, Kafka or downstream tasks and shares the disposable PostgreSQL network namespace. No service is published. The observer reads files inside the trusted peer or uses fixed Redis commands. The cache ACL restricts commands and keys. Each peer has one CPU, read-only root, no host mounts, bounded temporary storage, a 29-second outer deadline and cleanup on completion or interruption. Container caps are 64 MiB for Redis, 192 MiB for downstream and 512 MiB for Kafka, in addition to the Boot and database limits. Multiple independent API processes can still contend. Run the test groups sequentially on a development machine. A remote provider needs an equivalent private network, test identities, controlled failures, observer and cancellation semantics.

Run `node tests/spring-execution.mjs` with the existing test environment. The additional groups are `access`, `services`, `contention`, `operations` and `incidentReview`.

### Verification and measurements

Across authenticated synthetic runs and targeted retries, all 68 new contracts accepted the working submission and rejected the starter through an observed mismatch. All 56 earlier Spring contracts, 47 Hibernate, 59 Java, 69 design and 53 PostgreSQL cases passed after reruns. Parallel suites caused deadlines and blocked follow-ups. Fresh runs staggered by suite retained the original time limits. The totals combine multiple runs. Representative alternatives include a different response map implementation in the cache repair and explicit rollback configuration in the existing suite. Exhaustive alternative implementations remain open.

- Kafka recorded dispatch offsets 0 and 1 for A. Two insertion attempts created one event. PostgreSQL recorded one update from 30 to 31. The Redis refill returned 31 with 59,941 ms left. Competing writes returned 204 and 409 with two observed waits.
- Across the 68 contracts the median correct submission took 14.02 s (9.06–29.33 s) and the median faulty one 6.68 s, including polling. In a separate warm Docker measurement the Redis peer was ready in 131 ms and Kafka in 1.511 s. A cold broker under load took 3.633 s. A Kafka container sample showed 163.5 MiB, alongside 54.76 MiB for PostgreSQL. Peak memory remains unmeasured. The extended image reported 1,062,318,126 bytes including shared layers. No matching disposable containers remained after the sweep.
- Both desktop and mobile opened the lesson, ran the API, identified stale reads, submitted an alternative repair and opened revision. The mobile browser restored the desktop version and recovered a conflicting offline edit. Tablet accessibility checks, cancellation, oversized output, restricted destinations, protected failures, missing runtime and isolated restore passed. Real learner retention and provider-wide crash recovery remain unverified.

[Desktop client](images/batch-49l23/desktop-client.png) · [Stale read](images/batch-49l23/desktop-failure.png) · [Desktop repair](images/batch-49l23/desktop-passed.png) · [Tablet](images/batch-49l23/tablet-client.png) · [Mobile client](images/batch-49l23/mobile-client.png) · [Mobile failure](images/batch-49l23/mobile-failure.png) · [Mobile repair](images/batch-49l23/mobile-passed.png)

### Backend verification · 49L.2.4

In Project Studio open the final receipt milestone, expand **Build the receipt REST service**, then **Recover a checkout across services**. Run the starter and inspect the first cache divergence. Compare the payment rollback with successful eviction. Replay both interrupted operations and compare notification IDs to committed offsets.

The existing operations image supports the integrated exercises. See [backend closure](backend-closure.md) for provider setup, results, screenshots, pending criteria and the difference between a controlled interruption and an actual broker restart.

## Prior follow-up inventory · 49L.2.2

The [29 advanced families](spring-execution-coverage.json) originally reserved 58 implementation and investigation identities for 49L.2.3. Cover authorization and filter chains, OIDC and token lifecycle, CORS and CSRF, owner isolation, secured edits, security tests, readiness and admission, metrics and traces, pool starvation, executor saturation, caches and Redis, event publication, Kafka replay and quarantine, downstream failures, resilience, compensation, draining, rollout compatibility and production handoff. Preserve external OIDC, distributed coherence, cluster failover, fleet-wide throttling and multi-version rollout limitations until measured.

Carry forward full profile and invalid-configuration matrices, concurrent stale-write interleavings, richer domain-specific changes and assessments, arbitrary multi-request sessions, editable resource-file policies, stronger test mutation checks, lifecycle instrumentation and full tenant-scoped schema parity. The current client replays bounded public examples, and resources use fixed properties. The shared notebook quota and local Docker dependency remain. Prior Java, LLD, SQL and Hibernate depth gaps and postponed DSA execution stay open.



## 49N.5.2 · Receipt and consumer verification

The receipt debit rejects foreign or absent IDs and checks that the annotated service performed the intended write before it rolled back. The change and delayed correction reuse the same signed runner and Practice Hub. A second PostgreSQL connection checks the entire committed state after each request. A valid JDBC alternative can bind parameters in a different order while preserving the same behavior. The learner contract measures effects and business boundaries rather than requiring one implementation pattern.

Standalone Kafka consumers now must advance the real group's offset to the next record after the expected durable effect or dead letter. The observer does not participate in consumption. The sandbox has one local broker and the checked partition is fixed. Hosted identity, multi-node cache coherence, Kafka failover and orchestrator rollout behavior have separate acceptance requirements. [Framework 6.2 transaction annotations](https://docs.spring.io/spring-framework/reference/6.2/data-access/transaction/declarative/annotations.html) · [Boot 3.5 configuration](https://docs.spring.io/spring-boot/3.5/reference/features/external-config.html) · [Jakarta Persistence 3.1](https://jakarta.ee/specifications/persistence/3.1/jakarta-persistence-spec-3.1)
