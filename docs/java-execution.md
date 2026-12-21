# Local Java workspace · 49K.3

Use **Code in Java** on a supported Learn practice step, Practice Hub item, Knowledge detail, completed interview question or Two Sum. Return closes the dialog in place. Ctrl/⌘ Enter runs the sample, Shift adds submission. Ctrl/⌘ Alt I indents selected lines. Escape then Tab leaves CodeMirror. Java syntax, brackets and completion are local editor features. There is no language server or whole-project formatter.

## Start a private local session

Use Node 24.22.0 (verified), an already running loopback MongoDB (a disposable replica set for verification), Maven, and Docker Desktop with a local Unix socket Linux context. Start Docker yourself. Use a clean shell at the repo root. The worker requires exclusive use of port 4187. For this machine the existing `careeros-sandbox:21` image can be reused by inspecting its ID. The rebuild uses the following trusted dependencies.

```sh
npm ci
npm run build
docker pull eclipse-temurin:21-jdk-jammy
mvn dependency:get -Dartifact=org.junit.jupiter:junit-jupiter:5.12.2
mvn dependency:get -Dartifact=org.junit.platform:junit-platform-launcher:1.12.2
node scripts/java-worker/image.mjs "$HOME/.m2/repository"
```

Create a private environment file **once**, outside the checkout. Keep the receipt key with your private recovery material. Changing the workspace identity, database URI or key invalidates verification of old receipts. Pick a dedicated, unused local database. The following uses port 27017.

```sh
umask 077
( set -C
  printf 'CAREER_WORKER_TOKEN=%s\nCAREER_RECEIPT_KEY=%s\nLOGIN_PASSWORD=%s\n' \
    "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" "$(openssl rand -hex 16)" \
    > "$HOME/.careeros-java-local"
)
```

Verify the trusted image ID against the build output. Append the following settings once to that private file. The sample uses a dedicated local database. Change the URI before launch if the local replica uses a different port. Keep existing private workspace identities unchanged.

```sh
docker image inspect --format '{{.Id}}' careeros-sandbox:21
cat >> "$HOME/.careeros-java-local" <<'SETTINGS'
CAREER_AUTO_WORKER=1
NODE_ENV=development
DOTENV_CONFIG_PATH=/dev/null
LOGIN_USERNAME=learner
MONGODB_URI=mongodb://127.0.0.1:27017/careeros_java_local
SETTINGS
printf 'CAREER_IMAGE=%s\n' "$(docker image inspect --format '{{.Id}}' careeros-sandbox:21)" >> "$HOME/.careeros-java-local"
npm run start:java
```

For subsequent launches run **npm run start:java** from the built checkout with local Mongo running. Sign in at http://127.0.0.1:4000 as `learner` with the generated password. Start Docker Desktop yourself when you want execution. The API forks a private worker on first editor access, passing only PATH, HOME, the worker token, image and optional concurrency setting. The worker exits on IPC disconnect. Ctrl C stops the app. Other local launches can use the same four CAREER settings. The existing standalone worker command remains available with automatic startup disabled.

```sh
. "$HOME/.careeros-java-local"
env -i HOME="$HOME" PATH="$PATH" CAREER_IMAGE="$CAREER_IMAGE" \
  CAREER_WORKER_TOKEN="$CAREER_WORKER_TOKEN" node dist/api/execution/worker.js
```

If stopped, start Docker and choose **Retry connection**. If the pinned image is missing, restore it from the trusted build or verify and update its ID, then restart CareerOS. Check for a conflicting listener on 4187. A failed or interrupted run can be resubmitted from the saved version. Theory, notes, planning, practice and source editing have no worker startup dependency.

## Design practice

From Learn or Practice Hub, pick an LLD task. For patterns, trace the public example, then repair the starter or use **Build from scratch**. Compare the reference after a compiling submission. Write and debug share a notebook and are guided. The interview variation is a discussion prompt.

For a project, use **project/Solution.java** as the adapter, keep **Main.open()** and add assertions in **project/Checks.java**. Additional types can live in new files. Compile, try the sample and submit. A passing base unlocks a changed contract with a copy of the accepted source. The changed task tests the new rule and original cases together. The cache handoff deliberately replaces the old miss expectation with promotion. Review **Before the change** and compare versions in history. The combined reference requires a compiling changed submission outside an active round.

For one of the 18 timed rounds, lock your plan in Interview Lab. Submit the base within the deadline and lock the implementation report to start the change. Return to finish the defense. Reports can also describe external work. Only signed submissions provide behavioral evidence. The four related projects (refunds, meetings, board game, dependency scheduling) use untimed practice. Receipt and field-kit examples run in memory. Discuss the production transaction, retry and recovery boundaries separately.

The editor withholds hints in independent rounds. Guided work, disclosed answers and reported help restrict subsequent credit. A changed pass records the prior operation. This establishes regression behavior, without judging design quality or proving that code was refactored well. An unassisted change on library or field-kit opens a different task seven days later. Use Practice Hub to reopen the project, then enter its changed stage and choose delayed revision. A signed, timely independent pass there records retention for that family. The automated check moves synthetic receipts back in time.

[Pattern](images/batch-49k3/editorial.png) · [Coding](images/batch-49k3/coding.png) · [Diagnostic](images/batch-49k3/failure.png) · [Success](images/batch-49k3/success.png) · [Tablet change](images/batch-49k3/change.png) · [Mobile](images/batch-49k3/mobile.png)

## Learning and evidence

- All 51 existing coding items have adapters across 49 Java/OOP objectives. Six further tasks are attached to related prompts. Their original grading remains intact. Guided changes include FIFO priority dispatch, chronological receipt reconciliation, nested invoices and a fresh JUnit suite that must pass against a correct budget and fail against three defective implementations. The suite is evaluated behaviorally. A failing mutant can also result from an unrelated test error.
- After a protected invoice pass, try refund reconciliation without opening hints. A verified unassisted pass opens a different till-reserve implementation after seven days. The server uses signed dates and checks the deadline before disclosing the task. Exact reference matches ignoring whitespace are treated as helped on these two tasks. The ordinary no-help indicator alone never satisfies these transfer or retention checks. Other topics retain their existing conceptual transfer and revision paths. No real seven-day learner outcome has been observed.
- Practice Hub keeps the question history. The plan surfaces repeated compilation or logic failures and due implementation review. After a compiling submission, expand interview and revision guidance where available. Review the disclosed reference separately. The editor history can filter, archive, compare, restore and undo. Archiving only changes visibility.

## Trust and recovery

- The authenticated API validates the saved revision, exact files and operation ID. The loopback bearer-authenticated worker owns the queue and Docker access. Neither database nor signing credentials enter the worker. Hosted, demo and remote database execution are disabled. A missing token, unpinned image or failed startup probe prevents execution. Health can be cached for 10 seconds. Later Docker failures return unavailable.
- Default one active job, three waiting and one in flight per exercise. Only set `CAREER_WORKERS=2` in the worker environment if needed. Worker deadline 90 s. Each case uses a fresh container, no host mounts or external network, UID 65532, seccomp, dropped capabilities, no new privileges, read-only root, 32 MiB noexec tmpfs, 64 processes, one CPU, 320 MiB memory with no extra swap and 128 MiB Java heap. Eight Java files including Main.java, 24 KiB serialized, input up to 2,048 characters. Java 21 compilation disables annotation processors. Limits are 6 s compile, 4 s per Java invocation, 14 s inner watchdog, 17 s outer, 16 KiB combined streams and 4,096 characters per returned stream.
- Protected expectations stay in the worker. Only the current input enters a disposable process. Exact ordered text, CRLF normalization and one optional final newline apply across pilots. No floating-point tolerance is needed. Protected output and diagnostics are suppressed. Sample and custom output remain visible. JUnit checks run inside the container. The external comparison verifies observable behavior. It cannot certify test quality, implementation strategy, authorship, exhaustive concurrency safety or subjective design.
- The private local operator, checkout, Docker daemon, local Maven cache and loopback service are trusted. Containers share the Docker VM kernel. No public multi-tenant use, hostile host protection or independent sandbox review. Inputs can be observed inside the running case. Timing and verdicts can leak information. Exit-based resource classifications are diagnostic. The image builder resolves the local tag to its digest at build time. Verification used Temurin base `sha256:22f88be5b263ffcbe2e2d70eeea13478a6010736146194f0bfb7f68d91d5bbf1`.
- Saved notebooks sync on reopen through the versioned practice record. Already-open editors keep local drafts offline. Reconnect and resolve conflicts explicitly. One local replacement can be undone. Closing the browser permits a bounded run to finish. Lost jobs require a fresh run. There is no durable job queue. Repeated identical attempt sources use digest references within a notebook. Legacy full snapshots still load. Limits are 200 attempts per exercise and 700,000 serialized envelope characters with admission headroom. At capacity writes stop. Export before reaching this limit. External archival and quota expansion remain open.
- Signed receipts bind owner, edition, source and input digest, operation, mode, image, help, time and result. Only verified submissions contribute protected passes. Help and review affect later attempts. Prior guided submissions are treated conservatively. Public lesson examples, unrecorded help and copying remain possible. A pass without recorded help is a practice signal. Independent transfer and seven-day retention still require their own gates. Imported source survives a different workspace, where signatures cannot confer credit.

The API depends on an ExecutionProvider with readiness, execution, status callback and cancellation. LocalWorker owns transport and lifecycle. A future cloud provider still needs authenticated identity, remote attestation, signed result validation, quotas, private storage and recovery. The current edition binds a Java image digest, a loopback trust model and Java-specific source validation. No remote service is configured.

## Local measurements

49K.3 measured a 509 ms multi-file compile. Across 69 successful isolated submissions the median worker time was 2,154 ms (1,669–5,084 ms). Medians were 2,112 ms for 22 base projects and 4,741 ms for 22 changes. Each protected case starts a fresh container. The lifecycle sample used 24.93 MiB of 320 MiB and the worker measured 72,128 KiB RSS. Editor open took 821 ms desktop and 823 ms mobile. The lazy Lab chunk was about 164 kB gzip. Missing CLI, unavailable daemon and available worker probes took 70, 74 and 279 ms. These are single-machine observations, including cache effects.

### Earlier Java baseline

On the development Mac the built launcher reached its listener in 480 ms without an image setting and 272 ms with one. Neither launch contacted Docker. The first workspace GET took 67 ms with no Docker CLI, 76 ms with a disposable context pointing at an absent daemon socket and 306 ms with Docker available. The live Desktop daemon was left running. These single observations include process startup and cache effects.

A cold sample including worker startup took 873 ms, a warm sample 596 ms and multi-file compilation 561 ms. The authenticated run across 59 tasks had a median accepted submission time of 2,682 ms (range 1,887–4,572 ms). Jupiter took 3,275 ms and mutation-based test writing took 3,399 ms. Repeated submissions of a different loop took 2,371 and 2,369 ms. Worker RSS was 69,552 KiB and the waiting JVM container reported 25.16 MiB, about 93 MiB combined. This sample excludes Docker Desktop VM overhead, application and database memory. Peak and whole-machine consumption remain unmeasured.

The editor loaded only after activation (162.77 kB gzip). The Workspace chunk grew from 78.84 to 80.58 kB gzip. Editor open took 816 ms on desktop and 812 ms on simulated mobile. Chrome tested keyboard submission, dark mode, history restoration and offline conflict recovery. The tablet dialog passed the focused axe scan after making the scroll region keyboard accessible. Screen readers, physical phones and other browsers remain open.

## Reproduce the checks

After building, stop the interactive worker. Load the verified ID with `. "$HOME/.careeros-java-local"` and `export CAREER_IMAGE`. Run these serially with Chrome and a disposable local Mongo replica set. Set `DSA_TEST_MONGO_PORT` to its actual port. The browser test creates random databases. Dispose of the test replica afterwards.

```sh
node scripts/java-worker/coverage.mjs --check
node scripts/java-worker/verify.mjs
node scripts/java-worker/lifecycle.mjs
node scripts/java-worker/startup.mjs
node tests/java-code-browser.mjs --objectives
node tests/java-code-browser.mjs
node tests/java-code-browser.mjs --design-contracts
node tests/java-code-browser.mjs --design-ui
```

[Reassessment](images/batch-49k2/reassessment.png) · [Inventory](java-execution-coverage.json) · [Tracker](learning-requirements.md) · [Desktop failure](images/batch-49k2/desktop-failure.png) · [Correction](images/batch-49k2/desktop-accepted.png) · [Tablet](images/batch-49k2/tablet.png) · [Mobile failure](images/batch-49k2/mobile-failure.png) · [Mobile correction](images/batch-49k2/mobile-accepted.png)
