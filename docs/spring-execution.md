# Spring Boot workspace · 49L.2.2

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

## Required follow-up

The [29 advanced families](spring-execution-coverage.json) retain 58 implementation and investigation identities for 49L.2.3. Cover authorization and filter chains, OIDC and token lifecycle, CORS and CSRF, owner isolation, secured edits, security tests, readiness and admission, metrics and traces, pool starvation, executor saturation, caches and Redis, event publication, Kafka replay and quarantine, downstream failures, resilience, compensation, draining, rollout compatibility and production handoff. Preserve external OIDC, distributed coherence, cluster failover, fleet-wide throttling and multi-version rollout limitations until measured.

Carry forward full profile and invalid-configuration matrices, concurrent stale-write interleavings, richer domain-specific changes and assessments, arbitrary multi-request sessions, editable resource-file policies, stronger test mutation checks, lifecycle instrumentation and full tenant-scoped schema parity. The current client replays bounded public examples, and resources use fixed properties. The shared notebook quota and local Docker dependency remain. Prior Java, LLD, SQL and Hibernate depth gaps and postponed DSA execution stay open.

