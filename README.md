# DSA Tracker

A private, single-user interview practice workspace built with React, TypeScript, Express and MongoDB. The three curricula contain 938 entries. Each keeps its own notes, status and review schedule, including when an exercise appears in multiple topics.

## Run locally

Use Node.js 22.12 or newer and npm. Start a temporary workspace on your Mac without configuring MongoDB or login credentials.

```sh
npm ci
npm run dev
```

With an empty or absent `.env` and no local database or login settings, open the Vite URL printed in the terminal and choose **Open Demo Workspace**. The demo starts with sample solves, bookmarks, code, study notes and review history across all three curricula. The overview, due queue, activity heatmap and analytics use that history. All demo changes reset when the local API restarts.

To open a separate demo while a private local workspace is configured, run:

```sh
npm run dev:demo
```

This command ignores local dotenv and inherited database and login settings. It starts a loopback API on an available port.

For persistent development, start a disposable local MongoDB instance and configure a private local login.

```sh
cp -n .env.example .env
```

Fill in `MONGODB_URI`, `LOGIN_USERNAME` and `LOGIN_PASSWORD` in the ignored `.env`. The template shows a local MongoDB URI.

```sh
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`. Vite proxies to the API listener, which defaults to port 4000. A local API using a configured database reports a connection failure instead of switching to memory.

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
