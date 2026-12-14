# CareerOS · DSA Tracker

A private, single-user learning and interview practice workspace built with React, TypeScript, Express and MongoDB. The three curricula contain 938 entries. Each keeps its own notes, status and review schedule, including when an exercise appears in multiple topics.

Home brings together your next study activity, confirmed blocks and lesson continuation. Use **Search** or **Ctrl/⌘ K** to open a concept, DSA occurrence, pattern family or interview prompt. The planner can divide a daily budget across morning and evening windows. **Settings** includes playback language and workspace backup. [Batch 11 walkthrough, screenshots and audit handoff](docs/sprint-batch-11.md)

## Run locally

Use Node.js 22.12 or newer and npm. Run `npm ci` once in the clone. Choose the workspace according to where the records should live.

| Use | Command | Storage and sign-in |
| --- | --- | --- |
| Try the application on this Mac | `npm run dev:demo` | Isolated in-memory samples. Select **Open Demo Workspace**. An API restart clears demo changes. The launcher ignores private dotenv and inherited login/database settings. |
| Resume the original durable workspace | `npm run dev:workspace` | Reads private server configuration. Requires an existing, recognizable CareerOS database on a transaction-capable MongoDB deployment and the original workspace login. See the steps below. |
| Run the regressions | `npm test` | Uses test credentials and isolated memory by default. Supply only a disposable loopback replica's port via `DSA_TEST_MONGO_PORT` for database integration tests. Each fixture chooses its own database name. |

Open the localhost URL printed by Vite, usually `http://localhost:5173/`. The API listens on loopback. With a completely empty environment, `npm run dev` also opens the demo. If a private login is configured and its database binding is missing, private startup reports the missing setting.

### Daily study on a Mac

**Daily startup:** From the project directory in Terminal, run `npm run dev:workspace` and open the printed Local URL. Press Ctrl+C there after saves finish.

The workspace launcher restarts the local API when backend source changes and keeps the printed URL stable. If the page reports a version mismatch, refresh it. If the API stays unavailable, check the Terminal output, stop the launcher with Ctrl+C, and run the same command again. Keep the same browser profile and origin to recover unsaved drafts. A second launcher in the same checkout exits with a lock message. After a hard crash, check that the PID in `.env.workspace.pid` has stopped before removing the lock.

On this Mac, the restored private configuration has been verified against the original Atlas workspace. For a fresh clone, retrieve the original configuration using the steps below. Atlas-hosted records remain on their original database. Running the app against Atlas requires no local database installation.

1. Retrieve the original server-side configuration from the old laptop, private secret store or authorized deployment configuration. Confirm the original cluster **and database name**. If the old URI omitted the database path, establish which database the old application actually used before putting that name in the path. Preserve the original database user, encoded credentials, TLS and connection options. If adding a database name would change the default authentication database, keep the original effective authentication database via `authSource`.
2. On a fresh clone, create the ignored root configuration file. The existing Mac already has this file.

   ```sh
   umask 077
   cp -n .env.example .env
   chmod 600 .env
   nano .env
   ```

3. Fill in `MONGODB_URI`, **one** of `USERNAME` / `LOGIN_USERNAME`, and **one** of `PASSWORD` / `LOGIN_PASSWORD`. The app login and the MongoDB account serve different purposes. Restore `JWT_SECRET` or `SESSION_SECRET` if the original application used it. Legacy `USERNAME`, `PASSWORD` and `JWT_SECRET` take precedence per field. Both signing variables may stay blank if the original used the login-password fallback. Keep secrets in the private file. Percent-encode reserved characters in the MongoDB credentials inside the URI, for example `@` as `%40`. Dotenv quoting alone does not encode URI characters. Quote a standalone application password if it contains a literal `#`. Leave `DSA_RESTORE_EMPTY` unset.
4. Start in an ordinary local terminal. When you explicitly select a private file, the launcher takes the database, login and signing settings from that file alone. A missing or unreadable file stops startup. Run this from the checkout:

   ```sh
   npm run dev:workspace
   ```

   The root `.env` supplies the database and authentication configuration. To use a different private file, set `DOTENV_CONFIG_PATH` explicitly. Both paths ignore stale database and login aliases in the shell. The launcher first checks the database topology and reads a known curriculum topic before model initialization. It stops on an empty or unrecognized database. Two legitimate CareerOS databases can contain the same topics, so the owner must still confirm the intended binding. After normal initialization, sign in and check a familiar saved note, problem status and revision date.
5. Finish pending saves, then press **Ctrl+C** in the app terminal. After a Mac restart, repeat step 4. The Atlas service stays under its existing management. The app runs independently of Codex. Browser-only drafts require the same browser profile, origin and account. Reopen an interrupted edit, compare the confirmed version, and retry. Drafts on the old laptop require that browser profile.

**If startup stops.** A missing-variable message names the required setting. An access refusal calls for checking the database account, authentication database and permissions. The launcher reports the failing operation and a safe driver code. A `querySrv` error during `hello` means connection discovery stopped at DNS. Check the complete hostname and MongoDB credential encoding. A failure during `topics.findOne` means the driver reached the server but could not read the curriculum. An unrecognized curriculum calls for checking the original binding before retrying. An occupied API port can be changed with `PORT`; keep a consistent frontend origin for browser drafts. For temporary study while retrieving credentials use `npm run dev:demo`.

**Backup and recovery.** Historical Set 4, the retired Shaky status and historical activity with unavailable problems require the Batch 15 reader. The owner restore rehearsal and independent BSON recovery instructions are in the [legacy compatibility report](docs/sprint-batch-15-legacy-compatibility.md). Once signed in to the intended workspace, **Settings → Backup and restore** downloads a dated snapshot up to 3,800,000 bytes. Keep a private copy outside this checkout. For larger snapshots up to 32,000,000 bytes use the explicit backup CLI binding. Rehearse preview, confirmed restore and re-export on a separate disposable destination. A laptop move using the same original database needs no import, reset or manual migration. [Recovery and size limits](docs/data-reliability.md) · [Direct commands and deployment checklist](docs/production-deployment.md)

The optional `local:db` and `dev:local` tools operate a **separate** helper-managed replica. They are for an explicitly chosen local database. The existing-workspace workflow above connects directly to the owner's configured database.

## Study workflow

- **Overview** suggests a due review and a new exercise. Choose Graphs and DP, a topic, or curriculum order under Study plan settings. An optional interview date shows calendar days and remaining exercises. The weekly card shows a target, last week’s total, and the current streak. Weekly sessions count solves and completed reviews. The broader activity streak also includes revisit marks.
- **Problem library** groups exercises by topic and roadmap section. Search titles, patterns, short notes, platforms or tags. Use the stat cards to filter by status or bookmark.
- **Problem workspace** holds code, recall prompts, mistakes and notes. Record whether you solved independently, needed hints, or need more practice. Low confidence raises review priority. Study edits autosave after a short pause. Eligible drafts can be recovered after reopening the same browser profile. Conflicting edits retain a local copy. The full editor supports metadata and problem creation.
- **Revision** offers three review cadences, a due queue, snoozing, a heatmap and analytics. The default intervals are 1, 3, 7, 14, 30 and 60 days. Changing the preset recalculates active schedules across the workspace.
- **Study notes** supports Markdown, highlighted fenced code, a solution outline, optional structured snippets and mistakes, autosave, Markdown export and five earlier versions.
- **Workspace actions** includes list editing, refresh, JSON export and sign-out. Export includes the selected set, its activity history, shared notes and the device’s legacy progress recovery data. Protect exports as personal data.

## Practice and recovery

Open a problem workspace to start a timed attempt, practice on its external platform, record the outcome, and save lessons or code. Bookmarks live in the workspace. Expand the library’s **Interview focus** classification to inspect its editorial rationale. Under **Study plan settings**, choose one priority for a short session or keep both review and new practice.

Open **Workspace actions → Backup and restore** for a versioned all-set backup, a dry run with conflict counts, or archived record recovery. The existing single-set JSON export remains available. Mongo workspace snapshots require transaction support. For exact restoration into a fresh database, follow the empty-destination procedure in the [deployment runbook](docs/production-deployment.md). Browser drafts can be evicted. Finish saving before moving devices.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run audit:catalog
npm audit
```

The end-to-end test builds the application and uses installed Google Chrome with a fresh browser profile and a temporary in-memory API. Set `CHROME_PATH` to use a different Chromium executable. Unit and API tests run independently of the project’s dotenv file. For MongoDB integration testing, set `DSA_TEST_MONGO_PORT` to a **disposable local** mongod port before running `npm test`. The suite creates a uniquely named test database on loopback.

To list curriculum repetitions and difficulty disagreements, run `npm run audit:catalog -- --details`. This command reads the seed definitions without editing them.

## Build and hosting

```sh
npm run build
npm start
```

Express serves the API and built site from `dist/web`. Railway uses this entry point and `/api/health`. Vercel builds with `npm run vercel-build`, serves `dist/web` and routes API requests to `api/index.ts`. Hosted instances use server-side environment settings and HTTPS cookies. The API blocks demo sign-in and requires a configured login and persistent database.

A push to the connected Vercel Production Branch can deploy with the existing `MONGODB_URI`, username and password if the project exposes Vercel's system environment variables. No new production secret or manual database migration is required. Sign in once after upgrading. A branch Preview needs its own `PREVIEW_MONGODB_URI` and preview-scoped login pair. [GitHub integration](https://vercel.com/docs/git/vercel-for-github) · [Environment inventory, release checklist and rollback steps](docs/production-deployment.md)

The [Phase 3A audit](docs/phase-3a-audit.md), [reliability guide](docs/data-reliability.md) and [CareerOS architecture](docs/careeros-architecture.md) cover the current implementation. The [independent audit](docs/independent-audit.md) and [curriculum audit](docs/curriculum-audit.md) cover the latest findings. The earlier [engineering audit](docs/engineering-audit.md) contains the baseline, verification evidence and known limits. The project uses the [MIT License](LICENSE).

## Local theory studio

Run `npm run theory:dev` and open `http://127.0.0.1:4176/` for *The Last Ticket*, an isolated interactive episode about database concurrency. It runs with the existing dependencies and uses browser-local playback state. The independent `npm run theory:build` command writes to `dist/theory-lab`. [Episode walkthrough, screenshots and verification](docs/phase-4-progress.md)

Open `http://127.0.0.1:4176/?evaluation` for the local formative study, written comparison and seven-day follow-up. Sessions can be exported and deleted from the evaluation browser. [Moderator protocol and scoring](docs/theory-evaluation.md)

Open `http://127.0.0.1:4176/?episode=journey` for *The Journey of a Click*. Compare cold DNS, a valid cache hit and name failure, then step through TCP, TLS, HTTP and rendering on the successful paths. [Storyboard and assumptions](docs/the-journey-of-a-click.md)

In the local CareerOS workspace, open **Theory Studio** in the sidebar or visit `http://localhost:5173/#theory`. Use `npm run dev:demo` for an authenticated preview with temporary data. Pick an episode and use **Save progress** to bookmark a scene. A private Mongo-backed workspace can recover those confirmed bookmarks across devices. [Theory Studio recovery](docs/theory-progress-recovery.md)

The Journey of a Click offers opt-in English and Hinglish narration on loopback. Open **Narration and captions** and play the current scene with an installed local voice. [Narration preview and limitations](docs/theory-narration.md)

For the Journey revision pack, use **Theory Studio → Open visual revision**, or append `/#theory/recall/diagram` to the local workspace URL. The diagram, written interview prompt, upload case and optional three-day follow-up use your signed-in workspace. [Recall and recovery](docs/theory-progress-recovery.md#visual-recall-edition-1)

Open **Why is this object still reachable?** at `/#theory/jvm` on the signed-in workspace URL. For the standalone walkthrough, append `/?episode=jvm` to the URL printed by `npm run theory:dev`. The authenticated version also offers independent recall and the cancelled-batch transfer case. [JVM episode and narration scripts](docs/theory-jvm-reachability.md)

In Theory Studio, choose **Watch the episode** or open `/#theory/indexes/watch` to follow order 73 through a table scan and an index lookup. The six chapters have English and Hinglish subtitles. **Save progress** bookmarks the current chapter. **Explore & Experiment** opens the simulator at `/#theory/indexes`, and **Quick Revision** opens the recap at `/#theory/indexes/quick`. The standalone walkthrough uses `/?episode=indexes`. [Storyboard, scripts, and fixtures](docs/theory-indexing.md)

The indexing film is the V1 experience pilot. The local demo supports a full silent walkthrough, optional installed-voice narration, a seekable timeline, five-second skips, fullscreen and seven speeds from 0.5× to 2×. The selected speed persists in the current browser for your workspace. [Before-and-after screenshots, release checks and learner acceptance plan](docs/careeros-v1-pilot.md)

Theory Studio now offers guided films and revision sheets for all four original episodes. The catalog also links to two Core Java visual micro-lessons on reference semantics and record immutability. [Local routes and batch guide](docs/sprint-batch-01.md) · [Curriculum availability](docs/curriculum-manifest.md#careeros-theory-concept-map)

Use **Open Java visual path** in Theory Studio to study all 40 Core Java and OOPs concepts, including guided HashMap, dispatch, concurrency, and composition labs. [Coverage and local links](docs/sprint-batch-02.md)

Theory Studio now has complete DBMS and SQL and Hibernate visual paths, with interactive joins, PostgreSQL snapshots, entity lifecycle and N+1 fetching labs. [Local URLs, verification and database fixture command](docs/sprint-batch-03.md)

Theory Studio includes Operating Systems and Computer Networks visual paths, with guided labs for CPU scheduling, address translation, deadlocks and network troubleshooting. [Local links and fixture checks](docs/sprint-batch-04.md)

Open **Spring Boot** in Theory Studio for 30 visual objectives and four order-service labs covering request dispatch, request rejection, transactions and replay-safe writes. Reproduce the isolated Spring and PostgreSQL fixture with `mvn -f scripts/spring-verification/pom.xml test` on JDK 21. [Local routes, lab screenshots and verification](docs/sprint-batch-05.md)

Theory Studio includes 20 Low-Level Design and 25 High-Level Design objectives, with six labs covering payments, parking, traffic, caches, delivery and a URL shortener. Run `node --import tsx scripts/verify-design.ts` with JDK 21 to reproduce the payment and parking checks. [Local routes, lab screenshots and verification](docs/sprint-batch-06.md)

Use **Browse and search the curriculum** in Theory Studio to find all 215 objectives and four guided paths. The DevOps and Cloud path adds delivery, container storage, Kubernetes and rollback labs. Run `node --import tsx scripts/verify-devops.ts` with JDK 21 to reproduce the local Git and artifact fixture. [Full coverage, preview and verification](docs/sprint-batch-07.md)

### DSA Intelligence and timed practice

Open **DSA Intelligence** in Study overview to browse 23 pattern families, find an external problem by pasted URL, inspect recurring mistakes, or continue an evidence-based challenge. **Open timed DSA interview** starts a seeded five-checkpoint case with server-confirmed answers and an optional post-session reflection. [Local preview, coverage and verification](docs/sprint-batch-08.md)

Open **Study tutor** from the workspace sidebar to choose a time budget and get an evidence-linked next action. Start a session to sync its plan, pause or resume it on another authenticated device, and inspect the day’s learner reports and assessed work. The local demo uses temporary storage. [Tutor, local preview and verification](docs/sprint-batch-09.md)

### Career preparation workspace

Use **Career workspace** in the authenticated sidebar to set a career goal, plan available study windows, open a timed interview, or rehearse a saved project. Confirming a study block connects it to the existing tutor. [Local demo commands, workflow examples and recovery details](docs/sprint-batch-10.md)
