# CareerOS daily use

Open [CareerOS on Vercel](https://dsa-deependra.vercel.app/) for daily study. Use the same browser profile and origin for unsynced drafts. Hosted study and editing work without a local launcher. Execution workers are separate. See [hosted measurements and release checks](performance-51.md).

## Separate local workspace

**Resume the existing durable workspace** with the built app. Run `npm run build` once after installing dependencies or changing code.

```sh
cd /Users/deepu/Projects/dsa-tracker
npm run start:workspace
```

Open the printed Local URL, usually http://localhost:5173. Sign in and check Today for the expected subject and activity. This command requires the original private configuration and recognizable transaction-capable database. Do not enter real study work in a temporary workspace. An Atlas connection requires connectivity. An already loaded activity may keep a device draft during an interruption. Wait for confirmation after reconnecting.

Keep the same browser profile and origin for local drafts. The built launcher uses the existing workspace preflight, lock and login settings, serves the compiled API and web assets together on loopback and skips the development watcher. It defaults to `http://localhost:5173`. If that port is busy, stop the other launcher before retrying. If you already study on another localhost port, use `CAREEROS_WEB_PORT=5174 npm run start:workspace` with the original number. Changing the origin hides device-only drafts. Use `npm run dev:workspace` for live code editing. See [Batch 50 measurements](performance-50.md).

**For local execution** start the existing loopback Mongo replica and Docker Desktop yourself. Wait for `docker info` to report a server, then run **`npm run start:java`** from the built checkout and open http://127.0.0.1:4000. This launcher uses `~/.careeros-java-local`. Worker support is restricted to eligible local databases. The original remote workspace and a local learning database are separate. Changing launchers does not synchronize them. Keep one launcher running at a time.

No worker terminal is needed with `CAREER_AUTO_WORKER=1`. The Java worker starts on demand on 127.0.0.1:4187. SQL, persistence, Spring and browser labs start local jobs on demand. Without Docker, reading, progress, drafts, ordinary questions, planning, interviews and DSA tracking still work with the configured database available. Run, preview and protected executable credit require their workers. If Mongo itself runs in Docker, keep Docker running for storage too.

## One-time preparation or rebuild

- Use Node 24.22.0 and npm on this Mac. Run `npm ci` on a fresh checkout. Run `npm run build` before using the built launcher and after changing the source.
- Keep the original ignored configuration, login identity, database name and signing material. See [existing workspace setup](../README.md#daily-study-on-a-mac). For a separate local execution workspace, follow [private Java setup](java-execution.md#start-a-private-local-session) once. Keep a separate worker token and persistent receipt key. Do not regenerate either on ordinary startup.
- Check image IDs with `docker image inspect --format '{{.Id}}' IMAGE`. Set each private environment variable once to its verified full image ID. Tags below identify local builds. Docker images share layers.

| Use | Image and setting | Rebuild instructions |
|---|---|---|
| Java 21 and LLD | careeros-sandbox:21 · CAREER_IMAGE | [JDK, Maven and JUnit](java-execution.md) |
| SQL and connected DB | postgres:17.12-bookworm · CAREER_PG_IMAGE | [PostgreSQL](sql-execution.md) |
| JDBC and Hibernate | careeros-hibernate:6.6.15 · CAREER_ORM_IMAGE | [Hibernate](hibernate-execution.md) |
| Spring, Redis and Kafka | careeros-operations:3.5.8 · CAREER_BOOT_IMAGE | [Build Boot first, then the operations layer](spring-execution.md) |
| Frontend and connected delivery | careeros-browser:49p · CAREER_BROWSER_IMAGE | [Browser build](frontend-execution.md) with delivery and stable-sort labels |

The old delivery layer on this Mac lacked stable sorting. The new local tag was built with `docker build --network=none --pull=false -f scripts/browser-worker/Delivery.Dockerfile -t careeros-browser:49p scripts/browser-worker` using the installed careeros-browser:2 base. Check both capability labels before changing the browser pin. Private settings were left untouched.

## Recovery and shutdown

1. If startup fails, check the terminal message, original configuration path, Mongo availability and port conflicts. Stop the previous launcher and retry. Never initialize a blank database over an expected study history.
2. For a worker error, save the draft, check Docker, the pinned image and worker port. Restart the launcher if its environment changed. Reopen the draft before submitting. A timeout gives no grading evidence.
3. In **Settings → Backup and restore**, export the full workspace and keep the file privately off-device. Keep the original receipt key separately. An unsynced draft is not in the server backup. Preview the file, review conflicts and counts, and apply only to the intended workspace. Re-preview after edits. Check history, notes, bookmarks and a known exercise. Preserve the original snapshot. See [large backups and recovery](data-reliability.md).
4. Cancel outstanding jobs, close previews, wait for saved status and press Ctrl+C in the launcher terminal. The managed worker exits on disconnect. Stop separately launched workers in their own terminals. Check `docker ps` before stopping Docker. Leave unrelated services and persistent volumes alone.

The test Mac had a 7.75 GiB Docker VM with ten CPUs. The checkout measured 138 MiB of installed Node dependencies and 10 MiB of build output. Image listings were about 0.67–1.22 GB per tag before shared-layer accounting. One sample showed 134 MiB for Java, 162 MiB for a peer and 62 MiB for a temporary database. These are observations, not peak requirements. Run one heavy lab at a time on a 16 GB Mac.
