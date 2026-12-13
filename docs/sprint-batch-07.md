# CareerOS completion sprint · Batch 07

Open [Theory Studio’s curriculum](http://127.0.0.1:4191/#theory/curriculum) or the [DevOps and Cloud path](http://127.0.0.1:4191/#theory/devops), then choose **Open Demo Workspace**. The preview operates on loopback using disposable demo data. Recreate it after a restart with the following commands.

```sh
npm run build
env -i PATH="$PATH" NODE_ENV=development DSA_DEMO=1 DOTENV_CONFIG_PATH=/dev/null PORT=4191 npm start
```

## Coverage

DevOps and Cloud moved from **0/20 to 20/20** reviewed visual objectives. The full planned map moved from **195/215 to 215/215**. The counts below are objective routes. Existing standalone films and written Java lessons are outside these counts unless linked as an objective’s actual Watch or Explore mode.

| Subject | Reviewed and visual | Watch and Explore | Quick Revision | English interview prompt | Written-only objectives |
| --- | ---: | ---: | ---: | ---: | ---: |
| Core Java | 25 | 2 | 25 | 25 | 0 |
| OOPs | 15 | 2 | 15 | 15 | 0 |
| DBMS and SQL | 25 | 2 | 25 | 25 | 0 |
| Hibernate | 15 | 2 | 15 | 15 | 0 |
| Operating Systems | 20 | 3 | 20 | 20 | 0 |
| Computer Networks | 20 | 1 | 20 | 20 | 0 |
| Spring Boot | 30 | 4 | 30 | 30 | 0 |
| Low-Level Design | 20 | 2 | 20 | 20 | 0 |
| High-Level Design | 25 | 4 | 25 | 25 | 0 |
| DevOps and Cloud | 20 | 4 | 20 | 20 | 0 |
| **Total** | **215** | **26** | **215** | **215** | **0** |

The 20 DevOps objectives follow one Spring order-service change through Git, build, test, promotion, containers, deployment, observation and recovery. The four labs each have a three-chapter animated film. Sixteen shorter visual lessons cover topics without a dedicated experiment. [All stable objective IDs, prerequisites, modes and routes](curriculum-manifest.md#careeros-theory-concept-map)

| DevOps section | What the learner studies |
| --- | --- |
| Build and promote | Git branches, conflicts and review, continuous integration and release gates, managed dependencies, reproducible JARs and digests, environment promotion, Dockerfiles and caches, runtime layers and volumes, Compose, image provenance and patching |
| Run the order service | Linux process, file and permission boundaries, container resources and port mapping, runtime configuration, workload identity, cloud networking and zones, block/file/object storage and managed data, VM/container/serverless choices, IaaS/PaaS/SaaS, Kubernetes Pods, Deployments, Services and probes |
| Observe and recover | Rolling, blue-green and canary release strategies, compatibility and rollback, reviewed infrastructure plans and drift, logs/metrics/traces, incident response, backup rehearsals and RTO/RPO, unit-cost estimates and a delivery interview |

## Four DevOps labs

| Lab | What changes in the exercise |
| --- | --- |
| [From Git Commit to Production](http://127.0.0.1:4191/#theory/devops/devops:ci) | Inject a compile, unit, integration, quality or deployment failure. Compare a held approval with automated deployment, and identify the first gate that prevents promotion. |
| [What Is Actually Inside a Docker Container?](http://127.0.0.1:4191/#theory/devops/devops:containers) | Change the base, dependency, source or runtime environment inputs and predict the reused layers. Compare writable state and a named volume across stop/start and removal/recreation. Read the loopback port and volume configuration. |
| [Kubernetes: Why Did My Application Restart?](http://127.0.0.1:4191/#theory/devops/devops:probes) | Change the desired replica count and inspect readiness withdrawal, liveness restart, slow startup, Pod replacement and a staged rolling update. Read Pod identities separately from container restart counts and ready endpoints. |
| [The Deployment That Went Wrong](http://127.0.0.1:4191/#theory/devops/devops:release) | Compare three exposure strategies, readiness and error failures, an overall versus a candidate-cohort gate, and compatible or incompatible schemas. Inspect model metrics and events. Try a traffic rollback and check whether the previous binary can serve the migrated data. |

The shared player retains seven speeds, timeline, five-second skips, keyboard and fullscreen support, bilingual captions and optional installed-voice narration. Normal playback, experiments and opening an objective add no mastery evidence. Open-ended responses remain ungraded. The new protected delivery interview and invoice transfer reuse the authenticated response, assistance, answer-exposure and recovery contract.

## Curriculum discovery and continuity

The searchable index uses the generated manifest and lists actual counts and modes. Search titles, concepts or subjects, filter to one subject, or expand a guided path. The four paths reuse 22 named milestones across Java Backend Engineer, Computer Science Interview Foundations, System Design Preparation and the Full Backend Engineering Journey. Learners can start at any milestone. Continue Learning and path indicators reflect objectives actually opened by this workspace in the current browser. Protected responses and existing evidence still use authenticated persistence.

The manifest now points all ten subjects at a single local preview. Core Java and OOPs keep their shared visual navigator and distinct objective membership. Systems prerequisites now resolve from the target subject. The previous HLD handoff now links to the available DevOps path. A compact lazy search index avoids importing lesson text, experiments or reference keys into the catalog.

The browser audit checked **215 unique concept routes**, **215 visual explanations**, **215 Quick Revision diagrams**, **215 English interview prompts** and **517 internal lesson-link instances**. The content validator also checks IDs, subject counts, sourcing, prerequisite existence and cycles, and four guided paths. These checks establish local availability and basic educational structure. External source pages outside the representative technical review are references that may change.

## Verification and model boundaries

| Evidence | Result |
| --- | --- |
| Executed Git and Java fixture | Git 2.54.0 (Apple Git-157) and JDK 21.0.13.1 on macOS arm64. Created and resolved a real conflicting merge in a disposable repository without a remote. Verified one compiler failure and one successful build, matching SHA-256 digests for a timestamp-normalized JAR rebuild and copy, five actual configuration cases and one complete recovery of a disposable source-policy file. Run `node --import tsx scripts/verify-devops.ts` with JDK 21 installed or selected via `JAVA_HOME`. |
| Executed Spring fixture | Seven integration tests and one MVC slice test passed. The fixture uses Spring Boot 3.5.8, Framework 6.2.14, Security 6.5.7, Hibernate 6.6.36.Final, Java 21.0.13.1+2-LTS and disposable PostgreSQL 17.12. It verifies request boundaries, durable order writes and replay behavior. |
| Deterministic models | Six focused tests checked 24 pipeline cases, five cache boundaries, four storage outcomes, 30 replica and probe traces, 36 rollout combinations, and four synthetic cost cases. The rollout tests check per-cohort and aggregate arithmetic independently. |
| Application and data recovery | 174/174 tests passed against disposable MongoDB 8.2.6 in 30.89 seconds with zero failures, skips or cancellations. The mixed v5 restore includes the new `devops.order-delivery@1` protected edition alongside existing DSA, Java, interview and theory data. Retries preserve the first response and prior hints. A v5 reader shipped before the edition can reject backups containing it. |
| Browser and build | The four DevOps labs, cross-subject navigation, search, guided paths, continuation and protected transfer refresh were exercised in Chrome on desktop and emulated mobile. Tested areas passed axe. Content validation, lint, TypeScript, both production builds and `git diff --check` passed. |

The isolated Spring and file tests execute real behavior. The pipeline combines independently verified steps into modeled delivery stages. Docker 29.9.2 and kubectl v1.36.1 clients were installed, but a supported disposable daemon or cluster was unavailable for this turn. No runtime was installed, and none of the container, Kubernetes or rollout traces impersonates an executed deployment. The Kubernetes model assumes one container per Pod, ordinary Service endpoint routing and stated reconciliation steps. The rollout uses fixed synthetic rates of 1% and 30%, with illustrative exposure fractions and available old capacity. The cost example uses invented units called credits, with no provider price claim.

Physical-device and human screen-reader checks, learner retention, live cloud failover, production performance and voice quality across devices remain unmeasured. Browser-local milestone history is device-specific. Batch 11 can review top-level catalog placement and cross-device continuity with the learner. It can also refine lesson presentation based on observed study sessions.

[Git merge behaviour](https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging) · [Docker layers and writable state](https://docs.docker.com/engine/storage/drivers/) · [Kubernetes probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/) · [Deployment strategies](https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments)

## Loading and navigation

Five local Chrome 158.0.8127.109 runs used 1360 × 900, disabled cache, 2× CPU slowdown, 50 ms latency and 256 KiB/s. Timing starts after the catalog has loaded and ends at the first rendered view after each action. Gzip level 9 counts only the assets first requested in each step.

| Navigation | Median | Incremental gzip bytes |
| --- | ---: | ---: |
| Theory Studio to searchable curriculum | 804.4 ms | 8,937 |
| Theory Studio to DevOps after viewing the curriculum | 792.2 ms | 15,736 |
| DevOps overview to first Watch lesson | 800.3 ms | 7,773 |
| First Watch lesson to Explore | 799.9 ms | 5,601 |

The lazy catalog script increased from 10,441 to 10,906 bytes and the initial login script increased from 67,824 to 67,825 bytes. The subject figures include the shared layout, with navigation helpers already loaded by the curriculum. These timings describe the local throttled browser.

## Screenshots

[Curriculum search · desktop](images/sprint-batch-07/curriculum-desktop.png) · [Learning paths · mobile](images/sprint-batch-07/curriculum-mobile.png) · [Pipeline film · desktop](images/sprint-batch-07/pipeline-watch-desktop.png) · [Pipeline lab · desktop](images/sprint-batch-07/pipeline-lab-desktop.png) · [Container persistence · mobile](images/sprint-batch-07/container-mobile.png) · [Pod reconciliation · desktop](images/sprint-batch-07/kubernetes-desktop.png) · [Incident and rollback · mobile](images/sprint-batch-07/release-mobile.png)

## Batch 08 · DSA Intelligence and local browser-extension feasibility

> Keep existing attempt, recall, practice-plan and quick-log behavior. Phase 3D already records provenance-aware observations and learner-confirmed mistakes on a 12-occurrence Graph/DP pilot. The two anchored topological-order and 0/1-knapsack challenges have blind recognition and held-out transfer, evidence-sensitive mastery and explainable recommendations. Broader pattern coverage, confidence calibration and timed DSA interview simulation remain open. Start with bounded editorial review of a small new pattern cohort and publish explicit acceptance gates for broader activation. Add pre-answer confidence and sample-aware reporting only where objective comparisons exist. Reuse the timed interview session contract for a small deterministic DSA interview with withheld references and separate reasoning evidence. Verify retry, ownership, answer exposure, progress preservation and recovery at each step. Keep independently verified judge outcomes and optional local C++ execution on their own gates.
>
> For the extension feasibility pilot, first verify current LeetCode terms and Chrome extension policies. Use synthetic fixture tabs and pasted public URLs while feasibility remains unconfirmed. Permit any live current-tab metadata only if the policy gate explicitly supports it and the learner has invoked and granted the minimum permission. Never scrape, use undocumented APIs, read private solutions or infer a verdict from visiting a URL. Use versioned authenticated ingestion, an opt-in local outbox, stable occurrence selection, deduplication, revocation and the existing manual Quick log fallback. Keep the extension unpublished and all storage disposable. No production data, deployments or pushes.

[DSA Intelligence acceptance gates](dsa-intelligence-backlog.md) · [Evidence ingestion and consent](dsa-evidence-ingestion.md) · [Policy verification milestone](dsa-intelligence-backlog.md#next-batch--3d3-local-leetcode-extension-feasibility)
