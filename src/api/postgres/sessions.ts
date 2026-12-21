import type { Client } from "pg";
// Independent synthetic lab. Same resources, no application connection.
export async function sessions(open: (user: string) => Promise<Client>) {
  const a = await open("learner"),
    b = await open("learner");
  const steps: string[] = [];
  const act = async (c: Client, sql: string) => {
    const r = await c.query({ text: sql, rowMode: "array" });
    const label = (c === a ? "A" : "B") + " · " + sql;
    steps.push(
      label +
        " → " +
        (r.rows.length ? JSON.stringify(r.rows) : r.command + " " + (r.rowCount ?? "")),
    );
  };
  async function blocked() {
    for (let i = 0; i < 40; i++) {
      const r = await a.query(
        "select count(*) from pg_stat_activity where pid<>pg_backend_pid() and pg_backend_pid()=any(pg_blocking_pids(pid))",
      );
      if (r.rows[0].count === "1") {
        steps.push("B waiting · PostgreSQL reports A as blocker");
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw Error("Lock was not observed");
  }
  const read = "select qty from bins where id=1";
  const inc = "update bins set qty=qty+1 where id=1";
  try {
    await act(a, "create table bins(id int primary key,qty int,owner int)");
    await act(a, "insert into bins values(1,1,null),(2,1,null)");
    await act(a, "begin");
    await act(a, "savepoint hold");
    await act(a, inc);
    await act(a, "rollback to hold");
    await act(a, read);
    await act(b, inc);
    await act(a, read);
    await act(a, "commit");
    await act(a, "begin isolation level repeatable read");
    await act(a, read);
    await act(b, inc);
    await act(a, read);
    await act(a, "commit");
    await act(a, "begin");
    await act(a, read);
    await act(b, read);
    await act(b, inc);
    await act(a, "update bins set qty=4 where id=1");
    await act(a, "commit");
    await act(a, read);
    steps.push(
      "Lost update · two increments from 3 should have made 5. The stale assignment overwrote B.",
    );
    await act(a, "begin");
    await act(a, read + " for update");
    const claim =
      "update bins set owner=$1,qty=qty-4 where id=1 and owner is null and qty>=4 returning qty";
    await act(a, claim.replace("$1", "10"));
    const waiting = act(b, claim.replace("$1", "20"));
    void waiting.catch(() => {});
    await blocked();
    await act(a, "commit");
    await waiting;
    await act(b, "select owner,qty from bins where id=1");
    await act(a, "create table charges(ref text primary key)");
    const pay = "insert into charges values('P') on conflict do nothing";
    await act(a, "begin");
    await act(a, pay);
    const retry = act(b, pay);
    void retry.catch(() => {});
    await blocked();
    await act(a, "commit");
    await retry;
    for (const c of [a, b]) {
      await act(c, "set lock_timeout='1800ms'");
      await act(c, "begin");
    }
    const lock = (c: Client, id: number) =>
      act(c, "select id from bins where id=" + id + " for update");
    await lock(a, 1);
    await lock(b, 2);
    const pending = lock(b, 1);
    void pending.catch(() => {});
    await blocked();
    const outcomes = await Promise.allSettled([lock(a, 2), pending]);
    const victim = outcomes.findIndex((x) => x.status === "rejected" && x.reason.code === "40P01");
    if (victim < 0) throw Error("No deadlock victim");
    steps.push(
      (victim ? "B" : "A") +
        " · SQLSTATE 40P01 · abort and retry the whole transaction in key order",
    );
    await act(victim ? b : a, "rollback");
    await act(victim ? a : b, "commit");
    await act(a, "begin");
    await act(a, "select * from bins order by id for update");
    await act(a, "commit");
    return steps;
  } finally {
    await Promise.allSettled([a.end(), b.end()]);
  }
}
