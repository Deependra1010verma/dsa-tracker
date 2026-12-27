import { observeSessions, interpretation } from "./observe.js";
import { randomUUID } from "node:crypto";
import { isolated } from "../postgres/container.js";
import { JavaContainer, compare } from "../execution/sandbox.js";
import { validSource, type Result, type Job } from "../execution/contract.js";
import { cases, programs } from "./cases.js";
import type { Lab, Case } from "./scenario.js";
import { schema, driver } from "./project.js";

async function trial(job: Job, lab: Lab, row: Case, signal: AbortSignal): Promise<Result> {
  return isolated(
    process.env.CAREER_PG_IMAGE!,
    signal,
    async (open, name): Promise<Result> => {
      const c = await open("postgres");
      const password = randomUUID();
      try {
        await c.query(
          `revoke all on database postgres from public;
 revoke connect on database template1 from public;
 revoke create on schema public from public;
 create schema metrics;
 create extension pg_stat_statements schema metrics;
 create role learner login connection limit 3 password '` +
            password +
            `';
 grant connect on database postgres to learner;` +
            schema +
            (lab.ddl ?? "") +
            row.setup +
            `grant select,insert,update,delete on all tables in schema public to learner;
 grant usage,select on all sequences in schema public to learner;`,
        );
        const tables = (
          await c.query("select tablename from pg_tables where schemaname='public' order by 1")
        ).rows.map((x) => String(x.tablename));
        if (!tables.every((t) => /^[a-z_]+$/.test(t))) throw Error("Unexpected schema");
        // Failed transactions can consume identity values. Preserve existing identities and
        // compare newly inserted JDBC dispatches by their business columns.
        const originalDispatch = lab.checkLeases
          ? (await c.query("select coalesce(max(id),0)::text as id from dispatches")).rows[0].id
          : undefined;
        const snapshot = async () => {
          const state = [];
          for (const table of tables) {
            const generated = table === "dispatches" && originalDispatch !== undefined;
            const observation = generated
              ? "(case when x.id>$1::bigint then to_jsonb(x)-'id' else to_jsonb(x) end)::text"
              : "row_to_json(x)::text";
            const result = await c.query(
              "select count(*) n,md5(string_agg(v,'|' order by v)) digest,left(string_agg(left(v,140),',') filter(where rn<=3),320) preview from (select v,row_number() over(order by v) rn from (select " +
                observation + " as v from " + table + " x) rendered) a",
              generated ? [originalDispatch] : [],
            );
            state.push({ table, ...result.rows[0] });
          }
          return state;
        };
        const before = await snapshot();
        await c.query("begin;" + row.post);
        const expected = await snapshot();
        await c.query(
          "rollback;select setval(pg_get_serial_sequence('dispatches','id'),coalesce(max(id),1),count(*)>0) from dispatches",
        );
        const extra = Object.keys(lab.types ?? {}).map((p) => p.slice(6, -5));
        const monitor = observeSessions(c, lab.key === "pool" || lab.key === "locking");
        const result = await new JavaContainer(process.env.CAREER_ORM_IMAGE!)
          .persistence(
            job,
            password + "\n" + [row.t, row.r, row.n].join(" "),
            signal,
            name,
            driver(extra, lab.key === "shared", job.mode === "custom", !!lab.checkLeases),
          )
          .finally(monitor.stop);
        if (signal.aborted) return { status: "cancelled" };
        for (const key of ["stdout", "stderr"] as const)
          if (result[key])
            result[key] = result[key]
              .replaceAll(password, "[credential]")
              .replace(/^SLF4J\(W\):.*$/gm, "")
              .trim();
        if (job.mode === "compile" && result.status === "ran") return { status: "compiled" };
        if (job.mode === "compile" || !["ran", "runtime"].includes(result.status)) return result;
        const after = await snapshot();
        // External observation is separate from the pool checks inside the Java process.
        const stats = (
          await c.query(
            "select left(query,600) sql,calls,rows from metrics.pg_stat_statements where userid='learner'::regrole order by calls desc limit 128",
          )
        ).rows;
        const names = new RegExp("\\b(" + tables.join("|") + ")\\b", "i");
        const counts: Record<string, number> = {};
        const lines: string[] = [];
        for (const stat of stats) {
          const sql = String(stat.sql)
            .replace(/\/\*[\s\S]*?\*\/|--[^\n]*|'[^']*'/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          const kind = sql.split(" ")[0].toLowerCase();
          if (!["commit", "rollback", "begin"].includes(kind)) {
            if (
              !names.test(sql) ||
              !["select", "insert", "update", "delete", "with"].includes(kind)
            )
              continue;
            lines.push(stat.calls + " × " + sql + " · " + stat.rows + " rows");
          }
          counts[kind] = (counts[kind] ?? 0) + Number(stat.calls);
        }
        const reads = (counts.select ?? 0) + (counts.with ?? 0);
        const match = JSON.stringify(after) === JSON.stringify(expected);
        const show = (rows: typeof before) =>
          rows.map((r) => r.table + " (" + r.n + ") " + (r.preview ?? "")).join("\n");
        result.trace = [
          reads +
            (reads === 1 ? " read" : " reads") +
            " · commits " +
            (counts.commit ?? 0) +
            " · rollbacks " +
            (counts.rollback ?? 0),
          ...[monitor.report(), interpretation[lab.key]].filter(Boolean),
          ...(lab.checkLeases ? ["Independent PostgreSQL snapshot after Java returned. JDBC judge checked pool checkout and auto-commit reset."] : []),
          ...lines.slice(0, 5),
          "Before · first three rows per table",
          show(before),
          "After",
          show(after),
        ]
          .join("\n")
          .slice(0, 4096);
        if (job.mode === "custom" || result.status !== "ran") return result;
        const group = lab.checkLeases && /^(Connection still checked out|Pool lease did not reset)$/.test(result.stdout ?? "")
            ? "Connection ownership"
          : !match
          ? "Committed rows"
          : !compare(result.stdout ?? "", row.want)
            ? "Returned value"
            : lab.reads && (reads < lab.reads[0] || reads > lab.reads[1])
              ? "Read budget"
              : lab.writes && !counts[lab.writes]
                ? "Expected " + lab.writes
                : lab.rollback && !counts.rollback
                  ? "Rollback"
                  : lab.key === "stock" && !lines.some((x) => /for (no key )?update/i.test(x))
                    ? "Row lock"
                    : undefined;
        return { ...result, group, status: group ? "wrong" : "sample" };
      } finally {
        await c.end();
      }
    },
    true,
  );
}
export async function execute(job: Job, signal: AbortSignal): Promise<Result> {
  const start = Date.now();
  try {
    const lab = cases.get(job.id.slice(4));
    if (!lab || !programs.has(job.id) || !validSource(job.source) || job.runtime !== "hibernate")
      throw Error();
    const sample = await trial(job, lab, lab.cases[0], signal);
    if (job.mode === "submit" && sample.status === "sample") {
      for (const row of lab.cases.slice(1)) {
        const hidden = await trial(job, lab, row, signal);
        if (hidden.status !== "sample")
          return {
            ...sample,
            status: ["infrastructure", "cancelled", "memory", "timeout", "output"].includes(
              hidden.status,
            )
              ? hidden.status
              : "wrong",
            group: "Protected behavior",
            ms: Date.now() - start,
          };
      }
      sample.status = "accepted";
    }
    return { ...sample, ms: Date.now() - start };
  } catch {
    return { status: signal.aborted ? "cancelled" : "infrastructure" };
  }
}
