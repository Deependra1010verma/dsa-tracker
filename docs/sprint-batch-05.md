# CareerOS completion sprint · Batch 05

Open the [Spring Boot study path](http://127.0.0.1:4189/#theory/spring) and choose **Open Demo Workspace**. The path saves the last concept for that workspace in the current browser. Start with the Boot and dependency-injection sequence or use the concept selector to jump to a lab.

## Coverage

| Scope | Before | After |
| --- | ---: | ---: |
| Spring Boot reviewed objectives | 0/30 | 30/30 |
| Spring Boot objectives with visual teaching and revision | 0/30 | 30/30 |
| Spring Boot objectives with both narrative playback and a prediction lab | 0/30 | 4/30 |
| Whole CareerOS theory map | 120/215 | 150/215 |

All 30 objectives have a diagram, explanation, order-service example, common misconception, Quick Revision, English interview prompt and prerequisite or related-concept navigation. Four include animated three-chapter walkthroughs with synchronized captions and code. The remaining 26 use shorter visual material. There are zero written-only or placeholder Spring objectives. [All 30 objective IDs and routes](curriculum-manifest.md#spring-boot)

| Section | What the learner studies |
| --- | --- |
| Boot, wiring and configuration | Startup and ApplicationContext, IoC, constructor injection, bean lifecycle and scopes, component scanning, auto-configuration and starters, property precedence, profiles and externalized secrets |
| Requests and persistence | Servlet and Security filters, DispatcherServlet, handler mapping, path and query parameters, DTO binding and JSON, validation, HTTP methods and statuses, exception mapping, service boundaries, JPA repositories, transactions and proxies, propagation, stable pagination and Flyway migrations |
| Security and verification | Authentication and authorization, ownership, filter chains and interceptors, session and token trade-offs, CORS and CSRF, test slices, disposable integration fixtures and access-control regressions |
| Production practices | Health and Actuator exposure, metrics and logs, executor ownership, transaction-bound events, caching, timeouts, idempotent commands, graceful shutdown and an end-to-end design interview |

The order-management story reuses the Journey of a Click for the network prerequisite and links to Java/OOP, Hibernate and PostgreSQL isolation. The path distinguishes Framework behavior, Boot conventions and assumptions pinned by the fixture.

## Four labs

| Lab | Activity and verified boundary |
| --- | --- |
| [The Journey of an API Request](http://127.0.0.1:4189/#theory/spring/spring:mvc) | Follow `POST /orders` from the client and embedded servlet container through security, dispatcher, DTO conversion, validation, controller, service, repository and commit to the JSON response. Switch among seven request scenarios. |
| [Why Was My Request Rejected?](http://127.0.0.1:4189/#theory/spring/spring:validation) | Predict the status and stopping point. Compare 201 creation, 400 malformed JSON, 400 invalid input, 404 missing order, 409 inventory conflict, 401 missing authentication and 403 insufficient rights. |
| [The Transaction That Did Not Roll Back](http://127.0.0.1:4189/#theory/spring/spring:transactions) | Predict stock, order and audit state across eight cases. Compare successful commit, unchecked and checked exceptions, explicit rollback rules, `REQUIRED`, `REQUIRES_NEW`, and external proxy calls versus self-invocation. |
| [One Request, Two Orders?](http://127.0.0.1:4189/#theory/spring/spring:idempotency) | Recover from a lost response. Compare an ordinary retry, matching key and payload replay, conflicting payload, and both overlapping cases. A failed order rolls back its receipt. One committed outcome is bounded by the owner and key within this database. |

The player reuses seven speeds from 0.5× to 2×, seek, five-second skips, keyboard and fullscreen controls, English and Hinglish captions and optional installed-voice narration. Native narration is cue-based and speech may resume at the next cue after seeking. Ordinary playback and experiment predictions are optional and leave mastery unchanged. Interview Mode links to the authenticated order-service edition for [independent transfer](http://127.0.0.1:4189/#theory/recall/spring/transfer), diagram reconstruction and ungraded interview practice. First responses, hints and disclosure use existing evidence contracts.

## Reproduction and results

Run `mvn -f scripts/spring-verification/pom.xml test` with JDK 21. The test module starts an embedded PostgreSQL instance on loopback, runs the Flyway migration and uses synthetic users and orders. No CareerOS production bindings are used. Maven and the verifier's dependencies are needed only to reproduce the fixtures.

- **8 Spring tests passed** with zero failures, errors or skips. Seven use the Boot application with a disposable database and one is a focused MVC slice. Versions recorded at execution were Boot **3.5.8**, Framework **6.2.14**, Security **6.5.7**, Hibernate **6.6.36.Final**, Java **21.0.13.1+2-LTS**, and PostgreSQL **17.12**.
- The fixture verifies all **7 HTTP, 8 transaction and 5 retry cases** consumed by the browser, including statuses and error codes, persisted stock, orders and audit counts. It also checks dependency injection and bean scopes, safe migration, resource ownership, rollback of a failed claim, and a real loopback Tomcat create-and-read request. The two overlap cases confirm PostgreSQL blocked the competing request before releasing the first writer. Both leave one order. A matching retry returns the original identifier and Location, and a changed quantity is rejected.
- All **7 existing DB/Hibernate fixture tests** passed. The affected JDK 21 verifier passed **82 executable examples and 10 negative-compilation fixtures**. Thirteen Core Java interview code prompts match a verified runnable or diagnostic fixture.
- All **160 application regressions** passed in **31.99 seconds** against disposable MongoDB with zero failures, cancellations or skips. Tests cover authenticated protection, idempotent first responses, recovery, and restoring the new Spring edition together with existing workspace data using backup v5. The protected response key remained server-side in the built output. A v5 reader shipped before the Spring edition can reject backups containing the new identity.
- The full authenticated Chrome workflow passed all 30 Spring routes and four labs, browser-local continuation, playback and language controls, mobile retry and protected evidence after refresh in a second context. Tested regions passed axe in desktop light and emulated mobile dark. Content validation, lint, TypeScript, the application production build and standalone theory production build passed.

The fixture tests prove the behavior of this order service at the pinned versions. The browser replays those cases without executing Java or SQL. The fixtures use explicit Basic authorization for non-browser test clients. The browser-session CSRF and CORS lessons, caching, graceful shutdown, Actuator, metrics, and deployment scenarios use documented behavior and are outside the executable fixture coverage. Voice availability, physical-device and human screen-reader usability, learner retention, and production metrics remain unmeasured. [Framework transaction interception](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html) · [Transaction propagation](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html) · [Security filter architecture](https://docs.spring.io/spring-security/reference/servlet/architecture.html)

## Navigation and screenshots

Five local Chrome 158.0.8127.109 runs measured **798.0 ms median** from selecting the Spring card to painting the first diagram (788.0–802.8 ms). The run disabled cache and used 2× CPU throttling, 50 ms latency and 256 KiB/s. Entry fetched **25,639 gzip bytes** at level 9 including shared assets. The dedicated JS and CSS accounted for **18,760 bytes**. The lazy catalog JS grew from **9,778 to 10,054 bytes**. Login JS was **67,823 bytes**. This measures local navigation with simulated throttling.

[Request playback on desktop](images/sprint-batch-05/request-watch-desktop.png) · [Request experiment on desktop](images/sprint-batch-05/request-explore-desktop.png) · [Rejected request on mobile](images/sprint-batch-05/rejection-mobile.png) · [Transaction experiment on desktop](images/sprint-batch-05/transaction-desktop.png) · [Concurrent retry on mobile](images/sprint-batch-05/retry-mobile.png)

## Batch 06 · Low-Level and High-Level Design

> Cover all 20 Low-Level Design and 25 High-Level Design objectives in the existing manifest. Use the Spring order service and its reservation lifecycle as the shared story. Cover domain ownership and invariants, collaboration and patterns, state, replay, concurrency and testing for LLD. Cover measured requirements, capacity assumptions, API contracts, scaling and load balancing, caches and CDN, partitioning and replication, queues and streaming, outbox and compensation, overload, SLOs and observability, recovery, and the feed, storage and notifications cases for HLD. Give every objective an original visual, a practical example, a revision summary, and an English interview prompt with prerequisites. Focus up to four guided labs on concurrent reservation transitions, a bounded task scheduler, outbox redelivery and compensation, and cold-cache overload. Verify deterministic transitions, units, failures and replay with local fixtures. Keep transfer references server-side, preserve backup and existing evidence behavior, verify all 45 routes in desktop and mobile, and report measured costs and limits. Work locally without production data or additional infrastructure.
