# PostgreSQL workspace · 49L.1

## Local setup

Use the [existing local launcher and credential setup](java-execution.md#start-a-private-local-session) with a dedicated synthetic workspace, loopback MongoDB and Docker Desktop. Do not rotate the receipt key. The worker checks for a pinned image on a local Unix socket context. Start Docker yourself. An unavailable image leaves editing and saved work available.

From the checkout, after installing dependencies and building, add the pinned image setting once. Replace any existing `CAREER_PG_IMAGE` line instead of duplicating it.

```sh
npm ci
npm run build
docker pull postgres:17.12-bookworm
docker image inspect postgres:17.12-bookworm --format '{{.Id}}'
```

In your private `$HOME/.careeros-java-local` file add `CAREER_PG_IMAGE=sha256:…` using the full ID printed above. The verified 17.12 image digest here was `sha256:b05ed042e6779f57c6a9b67eb475035c254a7ac8b6dfb1280491aa5bd83da3b8`. Keep the existing Java image and login settings. Run `npm run start:java` for both workspaces. Each SQL job starts its own local process. There is no persistent learner database or SQL listener on the host.

## Learning path

Open **Learn → DBMS → Joins → Count without losing customers → Open SQL workspace**. Inspect tables, predict a result and run a selection with Ctrl/⌘ Enter. Add Shift for full submission. Every operation starts from the seed. Put related statements in the same draft. Close with **Return to activity**. The existing written comparison and conceptual checks keep their own records.

- For the 34 writing identities, use the [per-topic inventory](sql-execution-coverage.json). All 188 original questions retain their IDs. Related exercises reuse their parent Practice Hub entry.
- New work covers product sell-through, cashflow and refunds, salary bands, winners, balances, monthly growth, churn, conversion, error logs, reservation collisions, stock claims, dispatch gaps, materialized views, SKU pairs, repeat customers, moving means and receipt imports. Two delayed tasks cover pay gaps and last-attempt delivery failures.
- For fresh transfer, pass **Top two salary bands** or **Payment exception queue**, then choose **Try changed requirement**. An unassisted changed pass opens a different task seven days later under **Start delayed SQL**. Help, a disclosed solution or a prior written comparison on the same base exercise restricts later credit there. A fresh transfer is scored separately. Timing tests use synthetic signed dates. No real learner retention is inferred.
- For plans, select one query, then choose **Explain** or **Explain analyze**. Compare consecutive plans in the current workspace. In the query-plan lesson use **Compare active product index** for a measured before/after on 10,000 products. PostgreSQL chose a sequential scan followed by a bitmap heap/index scan here, each with 667 estimated and actual matching rows. Selectivity, statistics, sorting, join strategy and index maintenance matter. See [PostgreSQL EXPLAIN](https://www.postgresql.org/docs/17/sql-explain.html).
- **Record A and B** runs two real PostgreSQL connections. Step through recorded events, including savepoint rollback, non-repeatable and repeatable reads, a lost update, a guarded claim, a duplicate payment and a deadlock with ordered retry. Blocking is observed with `pg_blocking_pids`. Either transaction can be the victim. This is controlled replay, without arbitrary live session scheduling. See [isolation](https://www.postgresql.org/docs/17/transaction-iso.html) and [locking](https://www.postgresql.org/docs/17/explicit-locking.html).
- Use portable joins, aggregates, CASE, set operations and windows where possible. DISTINCT ON, JSONB operators, ON CONFLICT, FILTER support, trigger syntax and plan output need dialect review when moving between engines.

## Boundaries and recovery

The authenticated API takes a versioned source snapshot. The SQL provider forks a bounded worker with the image ID and local Docker environment. Only the fixed bridge and startup commands use a shell. SQL travels through PostgreSQL's wire protocol. Each learner and reference dataset gets a separate container, including the protected cases. Reference SQL and hidden errors stay server-side. Only the public result and a coarse protected verdict return. Privileges enforce read access or isolated schema ownership. The learner has no administrative role, host mounts or external network. See [PostgreSQL privileges](https://www.postgresql.org/docs/17/sql-grant.html).

One job at a time per API process. One CPU, 384 MiB including the swap limit, 64 processes, non-root, read-only root filesystem, dropped capabilities, 160 MiB temporary data volume, 8 MiB temporary directory. PostgreSQL defaults include a 2 s statement timeout and 1.2 s lock timeout. The independent client query limit is 5.5 s, worker watchdog 27 s and container watchdog 32 s after initialization. Session settings alone are not an isolation boundary. Initialization uses disposable storage with durability disabled. These exercises cannot demonstrate crash durability.

The last returned row set is compared by position with exact NULL handling and numeric scale normalization. Timestamp instants preserve fractional precision. No floating tolerance is implied. Declared unordered results compare as multisets. Write checks use a fresh connection for committed rows and schema metadata, including indexes, relationships and selected behavioral probes. A pass does not prove a specific algorithm, isolation level, complete equivalent DDL semantics or optimization quality.

The output stream is capped at 512 KiB per client, with up to 100 visible rows in pages of ten, 30 columns and a 60,000-character displayed data budget. Drafts allow 8,000 characters. The v5 practice record keeps source and signed result summaries with a 100-attempt per exercise and 700,000 serialized character aggregate cap. No result tables, plans or database files enter backups. Export before reaching capacity. A restored foreign workspace recovers source without inheriting trusted results. Offline edits require a previously opened editor. Conflicting drafts require an explicit choice. Retry interrupted work from saved SQL.

## Reproduction and measurements

After a production build, export the image variable in a test shell. Run browser scripts with Chrome and `DSA_TEST_MONGO_PORT` set to a disposable local replica port. They use synthetic credentials and random database names. The Java regression scripts use their separate image setting.

```sh
export CAREER_PG_IMAGE="$(docker image inspect postgres:17.12-bookworm --format '{{.Id}}')"
node scripts/postgres-runtime.mjs
node tests/postgres-browser.mjs
node tests/postgres-browser.mjs --ui
node --import tsx scripts/sql-coverage.ts --check
```

Local observations on this Mac, with no service-level guarantee

| Measurement | Observed |
|---|---:|
| Fresh database, seed and role connection | 463 ms |
| Mean query on a warm connection, 20 iterations | 0.34 ms |
| Fresh reset and query | 412 ms |
| Median of 53 accepted protected submissions | 1,897 ms |
| Range, including concurrent test load | 1,662–7,011 ms |
| Two-session exercise | 1,510 ms |
| Sampled container memory / database size | 56.58 MiB / 8,378,035 bytes |
| Launcher to listen without / with SQL setting | 445 / 250 ms |
| Workspace opening including route and probe | 1,091 ms |
| Lazy workspace / shared CodeMirror / on-demand formatter, gzip | 13.17 / 136.82 / 76.39 kB |

The startup samples include cache effects. No SQL worker is required at application launch.

[Schema](images/batch-49l1/schema.png) · [Failure](images/batch-49l1/failure.png) · [Correction](images/batch-49l1/success.png) · [Plan](images/batch-49l1/plan.png) · [Sessions](images/batch-49l1/sessions.png) · [Mobile](images/batch-49l1/mobile.png) · [Conflict](images/batch-49l1/mobile-conflict.png) · [Delayed](images/batch-49l1/delayed.png)



## 49N.4 · Beginner execution and evidence

The early runnable cases use a small supplies table for projection, filtering and scoped writes, followed by a branch-to-shipment join. Protected changes cover missing values, repeated keys, unmatched rows and writes that affect unintended rows. The inspection and delivery tracks add fresh SQL and a different seven-day transfer under the existing receipt policy. The JDBC lab uses the existing Java/PostgreSQL worker. Its fixtures test committed rows through a second connection.

Learner SQL submissions for WAL, backup and replication check selected state or query results. Physical replay and recovery have separate author fixtures. B-tree and plan outcomes depend on data and configuration. The two-session lab can observe a real blocker and deadlock victim. A successful result-only lock submission does not establish that behavior. [PostgreSQL joins](https://www.postgresql.org/docs/17/queries-table-expressions.html) · [NULL comparisons](https://www.postgresql.org/docs/17/functions-comparison.html) · [Isolation](https://www.postgresql.org/docs/17/transaction-iso.html) · [Locks](https://www.postgresql.org/docs/17/explicit-locking.html) · [EXPLAIN](https://www.postgresql.org/docs/17/sql-explain.html) · [WAL](https://www.postgresql.org/docs/17/wal-intro.html)
