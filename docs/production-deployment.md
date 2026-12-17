# Phase 2 environment audit and Vercel deployment checklist

Use the [Batch 46 production gates](sprint-batch-46-release-closure.md#production-gates-and-rollback) and [rollback runbook](sprint-batch-43-final-release-audit.md#safe-production-release-and-rollback) before acting. The earlier phase instructions below are historical. No hosting authorization is implied.

Use the [Batch 48F rollout and rollback procedure](sprint-batch-48f-final-optimization-release-closure.md#owner-review-and-release-procedure) for the optimization candidate, including index preparation and the guarded API compatibility floor.

## Automatic Production deployment

The existing GitHub integration can deploy the upgraded app when the release reaches the project's Production Branch. Production can reuse the current `MONGODB_URI`, username and password. There is no additional required Production secret or database migration. In the Vercel project, verify that the existing variables are scoped to Production and **Enable access to System Environment Variables** is selected. Check the Node.js version meets the repository minimum. The application accepts both existing login naming schemes. An instance that previously allowed access without a complete login pair needs one before release. Users sign in again once because the upgrade uses cookies. [Vercel GitHub integration](https://vercel.com/docs/git/vercel-for-github) · [Vercel system variables](https://vercel.com/docs/environment-variables/system-environment-variables)

Branch and pull request Previews can deploy on the same GitHub integration. To use their workspaces, configure the Preview-scoped `PREVIEW_MONGODB_URI` and a preview login pair. Use a disposable database and restricted database user. The live project's values and settings were outside the local verification.

## Environment boundaries

| Environment | Command or target | Database | Login and session |
| --- | --- | --- | --- |
| Local demo | `npm run dev` with an empty environment, or `npm run dev:demo` | In-memory sample progress, notes and review history. The dedicated command starts its own loopback API on an OS-assigned port and ignores inherited database variables. | Use **Open Demo Workspace**. The dedicated command also ignores dotenv and local login values. |
| Original private workspace on a new Mac | `npm run dev:workspace` | Use the exact original Atlas or replica URI and explicit database name. A read-only preflight checks for existing curriculum and a transaction-capable topology. | Restore the original application login and previously configured signing material in an ignored server-side file. The workspace launcher reads private database, login and signing settings from the root `.env` by default. `DOTENV_CONFIG_PATH` selects an alternate private file. |
| Isolated development | `npm run dev` | An explicitly supplied disposable Mongo URI uses normal insert-only startup. An empty environment enables the demo. | Private development requires a database and a login pair. |
| Automated tests | `npm test` and `npm run test:e2e` | In-memory by default. `DSA_TEST_MONGO_PORT` enables uniquely named fixture databases on loopback for `npm test`. | Test processes replace the workspace credentials with fixtures. The Vercel handler tests spawn processes with isolated environments. |
| Vercel Preview and custom targets | Environment-scoped Vercel settings | Set `PREVIEW_MONGODB_URI` to a disposable database. The account should have access to that database only. | Set a separate preview login pair. Use a separate signing key if configured. Sessions require HTTPS. |
| Vercel Production | Vercel Production settings | Keep the existing `MONGODB_URI` and its database name and user. | Keep the existing login pair and optional secret. Sessions require HTTPS. Sign in once after the upgrade. |

Preview and Production can both run with `NODE_ENV=production`. The API uses `VERCEL_TARGET_ENV` or `VERCEL_ENV` to identify the deployment. An unidentified Vercel function returns 503. An identified Preview selects only `PREVIEW_MONGODB_URI` and rejects an exact duplicate of the exposed production URI. Different strings can still reach the same database. Independently verify destination identity and privileges. Local scripts remain available on macOS without linking the directory to Vercel. [Vercel environments](https://vercel.com/docs/deployments/environments) · [Vercel system variables](https://vercel.com/docs/environment-variables/system-environment-variables)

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
| `DSA_BACKUP_MONGODB_URI`, `DSA_BACKUP_DATABASE` | Direct backup CLI | Both required for that command only. Provide explicitly to its process. |
| `DSA_RESTORE_EMPTY` | Recovery rehearsal | Optional switch for a separate empty destination. The existing-workspace launcher refuses this switch. |
| `MONGOD_BINARY`, `CAREEROS_LOCAL_DB_PORT`, `CAREEROS_LOCAL_DB_DIR` | Optional local replica helper | Overrides for an explicitly chosen separate replica. Atlas requires none. |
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

## Phase 3A release and recovery additions

Production continues to use the existing Mongo URI, login aliases and signing configuration. Preview requires its separate binding. No new Production credential or environment variable is required. The new optional fields, sparse pending-event index and note history are additive. Startup reconciles outstanding activity intents. The existing GitHub integration remains compatible subject to the actual Vercel settings. Local tests exercised the function contract and isolated storage.

- [ ] Before a release, close or save older editors and export any legacy device-only recovery data. Keep a separate infrastructure snapshot. Have a known deployment ID and a compatible rollback version available.
- [ ] Check Preview's database topology with its operator. A replica set or sharded deployment with transaction support is required for full workspace snapshot/restore and problem unarchiving. Ordinary progress writes also work on standalone MongoDB. Confirm index creation, transaction privileges, function duration, and response size on an approved Preview. [MongoDB deployment considerations](https://www.mongodb.com/docs/manual/core/transactions-production-consideration/) · [Vercel Function limits](https://vercel.com/docs/functions/limitations)
- [ ] In an authorized isolated Preview, exercise solve, review, note editing in two tabs, timer and retry, backup preview, archive and restore. Verify exact IDs, study dates and activity after a cold start.
- [ ] For a real recovery rehearsal, provision a new empty database. Point a **separate local private instance or disposable Preview** at it with its own credentials and optionally set `DSA_RESTORE_EMPTY=1` to suppress startup seeding there. This option has no effect on Vercel Production. Sign in, preview the v1 file, confirm zero conflicts, apply and compare the re-exported records. Remove the recovery flag and restart on that same disposable database. Verify historical notes, review dates, bookmarks, attempts, archives and all three sets.
- [ ] Check the real workspace's backup size against the app limit before relying on it. Rehearse your provider's infrastructure restore independently. If an application backup or rollback is incompatible with a historical schema, retain the source and restore to a separate database before investigating.
- [ ] Obtain explicit approval for Preview, then separately for production promotion. Confirm the actual Vercel environment and production data baseline through the previously documented rollout. Keep rollback and monitoring available. Rolling back the code alone does not restore data.

The Phase 3A synthetic rehearsal forced a late unique-index failure while importing multiple collections. The destination kept zero topics and problems. The retry succeeded and all five restored collections compared equal to the source, including BSON identities and timestamps. Hosted smoke tests and the provider-level recovery procedure remain operator release gates.


## Phase 3B.4 backup and recovery checklist

- [ ] Before promotion, confirm the approved Preview targets a disposable database, with transaction-capable topology and privileges for snapshots, schema indexes and restore. Exercise a version 5 browser round trip near the 3.8 MB application limit in the actual hosted Preview. Include a synced study preference, a seeded Java attempt, a recall outcome, a linked note, a completed interview and a Core Java exercise. The size rehearsal used the Vercel handler locally, and the Chrome workflow used the built app. Cloud routing, duration and payload behavior still need this check.
- [ ] Verify the existing MongoDB role can create and write the new learning-evidence collection in authorized Preview. The pilot uses the current database and authentication configuration.
- [ ] Keep the last compatible Phase 3A artifact before upgrading. For datasets that fit that schema, the dialog can export a compatible version 1 file. Recall outcomes, synced study settings and Java evidence can prevent that conversion. Keep a version 5 snapshot and use a compatible reader when those records are present. A workspace containing any open or completed interview cannot export to versions 1–4. A v4 export also requires that Core Java evidence and notebook links be absent.
- [ ] Rehearse the commands below with a separately named database and explicitly supplied credentials. Pause application writes during an actual operator restore. Start with an empty isolated destination for exact-ID recovery and keep service routing unchanged until verification. The URI must point to a transaction-capable cluster. The database name comes from the explicit variable and must use letters, digits, underscores or hyphens.
- [ ] Re-export the target and compare records, including occurrence IDs, note versions, attempt and recall outcomes, review dates and activity. A repeat preview should show zero additions. After an uncertain apply response, preview again before retrying. Resolve conflicts in a separate recovery database or retain the current deployment until the data is understood.
- [ ] Keep and rehearse a separate provider or MongoDB infrastructure backup. Use it for very large datasets, unsupported schemas, or a point-in-time restore. Release approval remains separate from verification.

Use Node.js and the repository dependencies on an operator machine that can reach the selected database directly. Set `DSA_BACKUP_MONGODB_URI` and `DSA_BACKUP_DATABASE` in that shell without pasting credentials into command history. The command uses these explicit variables and has no fallback to the hosted application connection. The file is published only when complete, refuses overwrite, and requires a local filesystem that supports hard links.

```sh
npm run workspace:backup -- export /safe/local/workspace-v5.json
npm run workspace:backup -- preview /safe/local/workspace-v5.json
npm run workspace:backup -- apply /safe/local/workspace-v5.json PREVIEW_TOKEN
```

Set the variables to the intended **destination** before preview and apply. Use the token from the preview for that destination. Provide a new export filename when verifying the restore. The CLI bypasses Vercel HTTP entirely. It accepts up to 32 MB and uses the same database transaction as browser recovery. The verified large round trip used 8 MB. Optional plans or cloud services are unnecessary. [Format, limits and recovery semantics](data-reliability.md) · [Vercel Function limits](https://vercel.com/docs/functions/limitations)

### Tutor session compatibility

Batch 09 uses the existing authenticated workspace database and environment variables. Before an approved rollout, verify on a disposable Preview database that the `tutorsessions` collection can initialize its partial unique active-session index, create and resume a session, handle a competing edit, and restore a marked v5 backup. Keep a reader that understands `tutor-sessions-v1` with any escrowed tutor backup. A pre-tutor reader rejects snapshots containing that marker. The local verification used isolated deployment configurations. Live Vercel configuration and performance remain a separate release gate. [Batch 09 evidence](sprint-batch-09.md)

### Batch 10 compatibility check

- The new modules use the existing single-owner authentication and MongoDB bindings. Verify the intended workspace and database isolation for each deployment target. This change adds no mandatory secret or migration command.
- Before an owner-approved upgrade, rehearse a marked v5 export, import preview and exact restore into an empty disposable replica. Include a confirmed plan, its tutor session, a saved interview draft, application history and a completed mock with a linked native section. Use the Batch 10 reader for exports carrying `career-workspace-v1`.
- Check the career journal limits and ensure the account has the existing create/read/update/restore privileges for the new `careerjournals` collection. Inspect actual hosted latency and configuration only during an approved release. [Local evidence and limits](sprint-batch-10.md)

## Batch 13 release candidate

The corrected local daily-use path can reopen the original configured Atlas workspace. Verification used disposable loopback replicas. The owner-authorized local Atlas connection was verified after fixing credential URL encoding and selecting the existing database name. Hosted verification remains a separate step. [Mac recovery commands](../README.md#daily-study-on-a-mac) Planned tutor starts, full snapshot exports and full restores require MongoDB transactions. A stale planner should show a conflict with an option to refresh. The owner should rehearse a moved and skipped block and an interrupted planned start in an isolated Preview before authorizing an internet-facing release.

Login now creates one operational `workspaceloginsessions` document with a token digest and an expiry index. Allow read, insert, delete and index creation for this collection in the intended database. Its TTL index removes expired rows. The server also checks the signed expiry on each use. Current aliases and signing configuration still apply. Previously issued cookies require one new login. Other devices keep their independent sessions after one device signs out. Application snapshots exclude operational logins.

The deployment still assumes one owner per database binding. Hosted workers now share one operational workspaceloginwindows counter per owner database. Permit reads, atomic updates with upsert, majority acknowledgement and TTL index creation. Eight failed credentials in a ten-minute window block new logins for its remainder, including valid ones. Already authenticated sessions remain independent. Failed counter access refuses sign-in. Local development uses process-local limits. A pre-Batch 45 rollback loses the shared counter enforcement. Keep ingress controls in place. Verify shared edge throttling, owner/database isolation, Preview bindings, HTTPS, operational recovery and current advisories before a hosted release. The local rehearsal grants no deployment approval.
