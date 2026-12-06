# Phase 2 environment audit and Vercel deployment checklist

[The independent release checklist](independent-audit.md) records the latest release findings.

## Automatic Production deployment

The existing GitHub integration can deploy the upgraded app when the release reaches the project's Production Branch. Production can reuse the current `MONGODB_URI`, username and password. There is no additional required Production secret or database migration. In the Vercel project, verify that the existing variables are scoped to Production and **Enable access to System Environment Variables** is selected. Check the Node.js version meets the repository minimum. The application accepts both existing login naming schemes. An instance that previously allowed access without a complete login pair needs one before release. Users sign in again once because the upgrade uses cookies. [Vercel GitHub integration](https://vercel.com/docs/git/vercel-for-github) · [Vercel system variables](https://vercel.com/docs/environment-variables/system-environment-variables)

Branch and pull request Previews can deploy on the same GitHub integration. To use their workspaces, configure the Preview-scoped `PREVIEW_MONGODB_URI` and a preview login pair. Use a disposable database and restricted database user. The live project's values and settings were outside the local verification.

## Environment boundaries

| Environment | Command or target | Database | Login and session |
| --- | --- | --- | --- |
| Local demo | `npm run dev` with an empty environment, or `npm run dev:demo` | In-memory sample progress, notes and review history. The dedicated command starts its own loopback API on an OS-assigned port and ignores inherited database variables. | Use **Open Demo Workspace**. The dedicated command also ignores dotenv and local login values. |
| Local development | `npm run dev` | Set `MONGODB_URI` to a disposable development database. Leave it blank for temporary memory storage. | Use a local username and password. The launcher reads the ignored `.env`; environment variables already set in the shell take precedence. |
| Automated tests | `npm test` and `npm run test:e2e` | In-memory by default. `DSA_TEST_MONGO_PORT` enables uniquely named fixture databases on loopback for `npm test`. | Test processes replace the workspace credentials with fixtures. The Vercel handler tests spawn processes with isolated environments. |
| Vercel Preview and custom targets | Environment-scoped Vercel settings | Set `PREVIEW_MONGODB_URI` to a disposable database. The account should have access to that database only. | Set a separate preview login pair. Use a separate signing key if configured. Sessions require HTTPS. |
| Vercel Production | Vercel Production settings | Keep the existing `MONGODB_URI` and its database name and user. | Keep the existing login pair and optional secret. Sessions require HTTPS. Sign in once after the upgrade. |

Preview and Production can both run with `NODE_ENV=production`. The API uses `VERCEL_TARGET_ENV` or `VERCEL_ENV` to identify the deployment. An unidentified Vercel function returns 503. An identified Preview cannot use the `MONGODB_URI` binding, even if a team or project setting exposes it there. Local scripts remain available on macOS without linking the directory to Vercel. [Vercel environments](https://vercel.com/docs/deployments/environments) · [Vercel system variables](https://vercel.com/docs/environment-variables/system-environment-variables)

## Environment variable inventory

| Variables | Where they apply | Requirement and upgrade impact |
| --- | --- | --- |
| `MONGODB_URI` | Vercel Production, Railway, standalone and local persistent API | Existing setting. Required for persistent storage and hosted operation. A connection failure returns 503. |
| `PREVIEW_MONGODB_URI` | Vercel Preview and custom targets | New in Phase 2. Required only for hosted non-Production storage. Use a separate disposable database and restricted database user. |
| `USERNAME` or `LOGIN_USERNAME` | Server login | Existing aliases. One populated username is required outside the credential-free demo. The original deployed precedence applies per field, with `USERNAME` taking precedence. |
| `PASSWORD` or `LOGIN_PASSWORD` | Server login | Existing aliases. One populated password is required outside the credential-free demo. `PASSWORD` takes precedence. |
| `JWT_SECRET` or `SESSION_SECRET` | Server session signing | Both names were already supported before Phase 1. `JWT_SECRET` takes precedence. When both are absent the configured login password supplies signing material. Phase 1 removed the fixed signing key. An independent high-entropy secret is optional. Changing the effective signing secret, username or password invalidates cookie sessions. |
| `VERCEL`, `VERCEL_ENV`, `VERCEL_TARGET_ENV` | Vercel runtime | Platform metadata. The function needs a target identifier. Use Vercel's automatic system variables. |
| `NODE_ENV`, `RAILWAY_ENVIRONMENT` | Runtime and hosting | Runtime/platform indicators. Production and hosted processes require MongoDB and ignore local dotenv files. |
| `PORT` | Standalone API and development launcher | Optional. Defaults to 4000. The development launcher configures Vite to proxy to its API's actual listener. Vercel owns its HTTP listener. |
| `DSA_DEMO` | Local development | Optional. The dedicated demo command sets it to `1`. Ordinary development enables demo with no database URI or login values. Set `DSA_DEMO=0` to disable that default. Hosted runtimes always disable demo. |
| `DOTENV_CONFIG_PATH` | Local development | Optional path override for the local server dotenv file. The demo and test runners isolate themselves from local dotenv. |
| `DSA_TEST_MONGO_PORT`, `CHROME_PATH` | Local and CI testing | Optional disposable MongoDB port and Chromium executable override. |

A Production deployment with a configured login pair can keep its credentials and signing settings. The original server also allowed access without a complete login pair. If the current deployment used that mode, set one username and one password using the existing variable names before upgrading. Phase 1 replaced browser bearer tokens with cookies, which requires a fresh sign-in. Phase 2 restored the original alias precedence so a deployment with both names populated continues using the same effective credentials. The only new app variable is the separate Preview MongoDB binding. There are no required `VITE_*` variables. Vite's frontend build loads neither dotenv files nor prefixed environment variables for browser use.

Git ignores real dotenv files and Vercel's local project directory. The root `.env.example` is the only tracked dotenv file. Vercel CLI source uploads also exclude dotenv files. Configure deployed values in the dashboard or the existing secret-management process. [Vercel CLI exclusions](https://vercel.com/docs/deployments/vercel-ignore) · [Vercel environment variable settings](https://vercel.com/docs/environment-variables/managing-environment-variables)

The demo button uses the dedicated `POST /api/auth/demo` endpoint and a separate demo cookie signed with a key generated for the local process. Preview and Production reject the endpoint even with `DSA_DEMO=1`. Hosted readiness returns 503 when a username, password or database binding is missing. Ordinary hosted sign-in issues a session only after storage initializes successfully. A missing login pair prevents database initialization. The fixture loader runs only for demo sessions with in-memory storage.

## Production data and startup behavior

No manual database migration is required. The upgraded startup path uses insert-only seed upserts. It keeps saved documents and their identifiers, notes, solved/revisit status, revision dates, pins, ratings, and activity. Existing topic metadata is preserved. Legacy records with missing or null curriculum fields remain readable under set one. Deleted seed exercises with archived keys or legacy topic/title references remain deleted. The application leaves the legacy topic index in place. Mongoose can still create its declared indexes when they are missing.

On the first successful startup, missing curriculum entries can be inserted. Existing difficulty values remain as saved, so Phase 1's curated difficulty corrections do not overwrite existing records. If a legacy unique topic-name index conflicts with an insertion, stop the rollout and inspect the issue on a disposable restore. Resolve any index or data maintenance separately from this app release.

The two versions use the same MongoDB collections. Browser-only state is stored by origin and device. Use the same production hostname to retain preferences and any recoverable progress on that browser. When switching laptops, server-stored progress follows the database. A pending same-tab draft and local-only settings do not transfer between devices. Export relevant legacy browser progress from the original device if it is still available.

## Before deployment

- [ ] Get explicit approval for the exact release and its target. The steps after this point describe an operator-controlled rollout.
- [ ] Record the currently healthy Vercel deployment ID, production hostname, and current Node.js, framework preset, and build settings. Keep the rollback deployment ID available.
- [ ] Confirm the existing project still uses the repository's Vercel routing and serves `dist/web` via `npm run vercel-build`. Use a supported Node.js version at or above 22.12. Verify the running function will receive Vercel's environment identifiers.
- [ ] In Vercel settings, verify the effective Production login pair and scoped variable **names**. Keep their values private. If the original pair is missing a username or password, provision the missing value before upgrading. If both aliases exist for a field, confirm the original name contains the expected value. Preserve the working MongoDB URI, database name, and connection access rules. Leave the Demo flag out of hosted settings.
- [ ] Restrict the production MongoDB credential to Production. Configure Preview with `PREVIEW_MONGODB_URI`, its own restricted database user, and its own app login. Verify access to the preview database and zero privileges on the production database. Review team-level, branch, and integration-provided variables as well as project settings. Variable changes take effect for new deployments. [Vercel variable scoping](https://vercel.com/docs/environment-variables/managing-environment-variables)
- [ ] Confirm a recent usable production backup through the existing backup process. Rehearse restoration against a disposable destination using an approved backup or a representative synthetic fixture. Record which backup would be used for incident recovery and keep it access-controlled.
- [ ] Record a read-only production baseline through the currently deployed UI once approved. Include counts by set, a known solved problem ID with its notes and dates, a due revision, a bookmark, a general note, and an activity entry. Keep any exports private.
- [ ] Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` and `npm run vercel-build`. Repeat the test suite with `DSA_TEST_MONGO_PORT` set to a disposable loopback MongoDB instance.

## Approved Preview and production cutover

- [ ] Deploy the approved revision to Vercel Preview with synthetic data only. Open the real HTTPS preview URL and check that `/api/health` returns 200 with `databaseReady: true` and `storageMode: "mongo"`.
- [ ] Verify same-origin sign-in, page reload, authenticated reads and sign-out over HTTPS. Check the session cookie carries Secure, HttpOnly and SameSite=Strict. Confirm a signed-out request to `/api/problems` returns 401. Review logs for startup failures without exposing connection details.
- [ ] On Preview only, create a disposable exercise and note, record a solve and review, and verify they persist through a cold start or redeployment using the same preview settings.
- [ ] Deploy the approved revision for the **Production environment** so it receives Production variables. Use the existing deployment workflow. Avoid assigning production traffic to a deployment built with Preview variables. [Vercel environments](https://vercel.com/docs/deployments/environments)
- [ ] Confirm the production hostname, readiness response, and one fresh sign-in. Start with read-only checks against the saved baseline. Existing IDs, notes, status, dates, bookmarks, activity and attribution to the selected set should match. Total counts can rise by the number of missing seed additions. Confirm API and static routing respond normally and review cold-start latency and errors in Vercel.

## Rollback and recovery

- If readiness fails, sign-in breaks or expected records are missing, pause production writes and inspect environment scope, the effective alias, database name and function logs. An empty workspace can indicate a different database binding.
- If the release is at fault, route the production hostname back to the recorded eligible deployment using the approved rollback workflow. That deployment carries its original environment snapshot. Some old revisions may run legacy seed reconciliation, so review its startup behavior and the retired `ALLOW_SEED_DELETION` setting before using it as a rollback target. [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback)
- Application rollback does not undo database changes. Preserve records written since the release. If recovery is needed, first restore to a separate database, compare stable IDs and newer writes, and approve the recovery plan before changing a production binding.

## Verification performed locally

The Vercel build command and exported function handler were exercised locally against Vercel's documented Node.js function contract. The handler test checked legacy alias precedence, secure cookie attributes, a session across independent instances, missing environment metadata, and Preview's refusal to use a Production-only binding. Two cold starts on disposable MongoDB preserved exact legacy documents across all five collections, retained the legacy index, respected an archived deletion, and added missing seeds once. A separate Preview database received its own seeds and had none of the production fixture's progress. [Vercel Node.js runtime](https://vercel.com/docs/functions/runtimes/node-js)

Lint, type checks, the Vercel build and the local browser workflow passed. The default suite passed 13 tests and skipped the Mongo-only case. All 14 tests passed with disposable MongoDB. Deployment tests passed with the demo flag set in both Vercel environments, with and without usable database configuration.

Chrome signed in and reloaded over loopback HTTPS using the Vercel handler and disposable MongoDB. It accepted the hosted cookie and returned to the sign-in screen on logout. Chrome opened the Vite demo with an empty dotenv file and rendered the populated weekly plan, revision queue, heatmap, analytics and study notes. It also verified the dedicated demo launcher, reload and sign-out. A build with synthetic server and `VITE_*` values omitted both markers from browser assets. The normal production-build browser workflow also passed.

The live Vercel project settings, hosted deployment routing and production data remain outside the local verification. No production credentials were needed.
