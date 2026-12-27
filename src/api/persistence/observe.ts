import type { Client } from "pg";

// The database connection belongs to the grader. Only counts leave the observer.
// Samples provide lower bounds and must never decide a submission.
export function observeSessions(c: Client, enabled: boolean) {
  let open = 0,
    transactions = 0,
    waiting = 0,
    samples = 0;
  let pending: Promise<void> | undefined;
  const timer = enabled
    ? setInterval(() => {
        if (pending) return;
        pending = c
          .query(
            "select count(*) sessions,count(xact_start) tx,count(*) filter(where wait_event_type='Lock') waiting from pg_stat_activity where usename='learner'",
          )
          .then(({ rows }) => {
            open = Math.max(open, +rows[0].sessions);
            transactions = Math.max(transactions, +rows[0].tx);
            waiting = Math.max(waiting, +rows[0].waiting);
            samples++;
          })
          .catch(() => {})
          .finally(() => {
            pending = undefined;
          });
      }, 80)
    : undefined;
  return {
    async stop() {
      clearInterval(timer);
      await pending;
    },
    report() {
      return samples
        ? "PostgreSQL samples · up to " +
            open +
            " connected, " +
            transactions +
            " in transaction, " +
            waiting +
            " waiting for a lock. Brief activity may be missed."
        : "";
    },
  };
}
export const interpretation: Record<string, string> = {
  states: "A detached change needs a managed copy. Compare the update with the final stored cents.",
  context:
    "A repeated find in one context can reuse the managed object. Clearing the context forces another load.",
  flush: "Flush sends pending SQL. Check the final row to see whether the transaction committed.",
  transactions:
    "A statement can affect a row and still roll back. Compare learner SELECTs, updates and rollback with the committed rows. The grader checks observed statements and state without inferring the exact Java call sequence.",
  batching:
    "PostgreSQL counts statements. The trusted ten-row reference uses three JDBC batches of up to four. Your batch count is not observable here.",
  pool: "Connected sessions include idle pool connections. The reference exhausts two leases and verifies recovery after release.",
  shared:
    "A repeated query across sessions can avoid a second read. Direct cache hits are measured only in the reference fixture.",
  locking: "A waiting writer may see a newer version. Compare the final revision and the number of successful updates.",
  cache: "Compare repeated reads before and after invalidation. The reference records one Hibernate L2 hit after clearing the Spring cache.",
  import: "In the reference, flushing and clearing every eight rows bounds the managed set during a 128-row import. This measures attached objects, not heap bytes.",
  bulk: "Bulk updates bypass managed copies. Refresh before relying on the in-memory value.",
};
