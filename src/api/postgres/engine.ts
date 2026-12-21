import type { Client, QueryArrayResult } from "pg";
import { isolated, setup } from "./container.js";
import { lessons } from "./cases.js";
import type { Job, Outcome, Table } from "./contract.js";
import { sessions } from "./sessions.js";
type Result = QueryArrayResult<(string | null)[]>;
async function query(c: Client, text: string) {
  const raw = await c.query({ text, rowMode: "array" });
  const sets: Result[] = Array.isArray(raw) ? raw : [raw];
  const result = sets.filter((s) => s.fields.length).at(-1);
  const affected = sets.reduce(
    (n, r) => n + (/^(DELETE|UPDATE|INSERT|MERGE)$/.test(r.command) ? (r.rowCount ?? 0) : 0),
    0,
  );
  const table: Table = {
    columns: result?.fields.map((f) => f.name) ?? [],
    rows: result?.rows ?? [],
    count: result?.rows.length ?? 0,
    affected,
  };
  return { table, types: result?.fields.map((f) => f.dataTypeID) ?? [] };
}
function cap(t: Table): Table {
  if (t.columns.length > 30 || JSON.stringify(t.rows.slice(0, 100)).length > 60000)
    throw Error("Reduce the number or width of returned columns.");
  return { ...t, rows: t.rows.slice(0, 100) };
}
const catalog = `select c.relname,c.relkind, c.reltuples::int as estimate,
 (select string_agg(a.attname||' '||format_type(a.atttypid,a.atttypmod)||case when attnotnull then ' not null' else ' nullable' end,', ' order by attnum) from pg_attribute a where attrelid=c.oid and attnum>0 and not attisdropped) as columns,
 (select string_agg(pg_get_constraintdef(oid),', ' order by 1) from pg_constraint where conrelid=c.oid) as constraints,
 (select string_agg(indexdef,', ') from pg_indexes where schemaname='public' and tablename=c.relname) as indexes
 from pg_class c where relnamespace='public'::regnamespace and relkind in ('r','p','m','v') order by 1`;
const quote = (n: string) => '"' + n.replaceAll('"', '""') + '"';
async function state(c: Client, id: string) {
  const { rows } = (await query(c, catalog)).table;
  if (rows.length > 12) throw Error("Too many objects");
  const data = [];
  for (const [name, kind, , cols] of rows) {
    const values = (
      await query(
        c,
        "select count(*),md5(string_agg(row_to_json(t)::text,',' order by row_to_json(t)::text)) from public." +
          quote(name!) +
          " t",
      )
    ).table.rows;
    data.push([name, kind, cols, values]);
  }
  const checks = await query(
    c,
    `select conrelid::regclass::text,contype,convalidated,conkey,confrelid::regclass::text,confkey from pg_constraint where connamespace='public'::regnamespace order by 1,2,4`,
  );
  const indexes = await query(
    c,
    `select indrelid::regclass::text,amname,indkey,indnkeyatts,indisunique,indpred is not null from pg_index i join pg_class c on c.oid=i.indexrelid join pg_am a on a.oid=c.relam where c.relnamespace='public'::regnamespace order by 1,2,3`,
  );
  // Evaluate the installed predicate over the fixture, not its spelling. Only the restricted
  // learner connection ever runs catalog expressions or reads user-created objects.
  if (["pg17-query-plan-1@1", "pg17-index-cost-1@1", "pg17-composite-index-1@1"].includes(id)) {
    const predicates = await query(
      c,
      "select pg_get_expr(indpred,indrelid) from pg_index where indrelid='public.catalog'::regclass and indpred is not null",
    );
    for (const [expr] of predicates.table.rows) {
      data.push(
        (
          await query(
            c,
            "select md5(string_agg(id::text,',' order by id)) from public.catalog where " + expr,
          )
        ).table.rows,
      );
    }
  }
  if (id === "pg17-normalization-2@1") {
    const invalid = await c.query("insert into stock(sku,qty,label) values('Q',1,'')").then(
      () => false,
      (e) => e.code === "23514",
    );
    if (!invalid) return "invalid label";
  }
  if (id === "pg17-transactions-2@1") {
    await c.query(
      "update stock set qty=qty where sku='B';update stock set qty=qty+1 where sku='B'",
    );
    data.push((await query(c, "select * from audit order by 1,2,3")).table.rows);
  }
  if (id === "pg17-transactions-1@1") {
    const r = await query(c, "select n_tup_upd from pg_stat_user_tables where relname='stock'");
    if (Number(r.table.rows[0]?.[0]) < 2) return "missing updates";
  }
  return JSON.stringify([data, checks.table.rows, indexes.table.rows]);
}
function normalize(value: string | null, oid: number) {
  if (value === null) return null;
  if ([20, 21, 23, 1700, 700, 701].includes(oid) && /^-?\d+(\.\d+)?$/.test(value))
    return value.includes(".") ? value.replace(/0+$/, "").replace(/\.$/, "") : value;
  if (oid === 1184 && Number.isFinite(Date.parse(value))) {
    const fraction = (value.match(/\.(\d+)/)?.[1] ?? "").padEnd(6, "0");
    return new Date(value).toISOString() + fraction.slice(3);
  }
  return value;
}
type Observation = { table: Table; types: number[]; state: string };
export function compare(a: Observation, b: Observation, unordered = false) {
  const encode = (o: Observation) => {
    const rows = o.table.rows.map((row) =>
      JSON.stringify(row.map((v, i) => normalize(v, o.types[i]))),
    );
    return JSON.stringify(unordered ? rows.sort() : rows);
  };
  if (a.types.length !== b.types.length) return "Check the number and order of output columns.";
  const numeric = (oid: number) => [20, 21, 23, 700, 701, 1700].includes(oid);
  if (
    a.types.some(
      (t, i) =>
        (numeric(t) !== numeric(b.types[i]) ||
          ([1082, 1114, 1184].includes(t) && t !== b.types[i])) &&
        a.table.rows.some((r) => r[i] !== null),
    )
  )
    return "Check numeric and temporal column types.";
  if (a.state !== b.state) return "Check committed records, schema and required invariants.";
  if (a.table.count !== b.table.count)
    return "Row counts differ. Check join cardinality, ties and filters.";
  if (encode(a) !== encode(b))
    return "Values or ordering differ. Check NULL handling and deterministic tie breaks.";
  return "";
}
export async function execute(job: Job, image: string, signal: AbortSignal): Promise<Outcome> {
  const begin = Date.now(),
    lesson = lessons.get(job.id)!;
  const result = (status: Outcome["status"], fields: Partial<Outcome> = {}): Outcome => ({
    status,
    ms: Date.now() - begin,
    ...fields,
  });
  let hidden = false,
    author = false,
    phase = "init";
  const observe = async (index: number, reference: boolean) => {
    author = reference;
    phase = "init";
    return isolated(image, signal, async (open) => {
      await setup(
        open,
        job.mode === "sessions" ? "SELECT 1" : lesson.setup[index],
        lesson.write || job.mode === "sessions",
      );
      return run(open, index, reference);
    });
  };
  async function run(
    open: (user: string) => Promise<Client>,
    _index: number,
    reference: boolean,
  ): Promise<Observation | Outcome> {
    phase = "lab";
    if (job.mode === "sessions") return result("ran", { steps: await sessions(open) });
    const c = await open("learner");
    const init = Date.now() - begin;
    const started = Date.now();
    try {
      phase = "query";
      if (job.mode === "inspect") {
        const t = (await query(c, catalog)).table;
        t.samples = [];
        for (const r of t.rows) {
          const { table } = await query(c, "select * from public." + quote(r[0]!) + " limit 5");
          const count = (await query(c, "select count(*) from public." + quote(r[0]!))).table
            .rows[0][0];
          r[2] = count;
          r[1] =
            (
              { r: "Table", p: "Partitioned", v: "View", m: "Materialized view" } as Record<
                string,
                string
              >
            )[r[1]!] ?? r[1];
          t.samples.push(table);
        }
        t.columns = ["Table", "Kind", "Rows", "Columns", "Relationships & constraints", "Indexes"];
        return result("ran", { table: cap(t), init, query: Date.now() - started });
      }
      if (job.mode === "plan" || job.mode === "analyze" || job.mode === "compare") {
        if (job.mode === "compare" && job.id === "pg17-query-plan-1@1") {
          const before = (
            await query(
              c,
              "EXPLAIN (ANALYZE,BUFFERS) SELECT count(*) FROM catalog WHERE active AND region=2",
            )
          ).table;
          await c.query(
            "create index active_regions on catalog(region) where active; analyze catalog",
          );
          const after = (
            await query(
              c,
              "EXPLAIN (ANALYZE,BUFFERS) SELECT count(*) FROM catalog WHERE active AND region=2",
            )
          ).table;
          return result("ran", {
            plan:
              "Before\n" +
              before.rows.flat().join("\n") +
              "\nAfter\n" +
              after.rows.flat().join("\n"),
            init,
            query: Date.now() - started,
          });
        }
        const plan = (
          await query(
            c,
            "EXPLAIN (" +
              (job.mode === "analyze" ? "ANALYZE, BUFFERS, " : "") +
              "FORMAT TEXT) " +
              job.source,
          )
        ).table;
        if (plan.columns[0] !== "QUERY PLAN") throw Error("Select one query for EXPLAIN.");
        return result("ran", {
          plan: plan.rows.flat().join("\n").slice(0, 12000),
          init,
          query: Date.now() - started,
        });
      }
      const v = await query(c, reference ? lesson.sql : job.source);
      const elapsed = Date.now() - started;
      if (job.mode === "run") return result("ran", { table: cap(v.table), query: elapsed, init });
      await c.end();
      let snapshot = "";
      if (lesson.write) {
        const fresh = await open("learner");
        try {
          snapshot = await state(fresh, job.id);
        } finally {
          await fresh.end();
        }
      }
      return { ...v, state: snapshot };
    } finally {
      await c.end().catch(() => {});
    }
  }
  try {
    const sample = await observe(0, false);
    if ("status" in sample) return sample;
    const table = cap(sample.table);
    for (let i = 0; i < lesson.setup.length; i++) {
      hidden = i > 0;
      const actual = i === 0 ? sample : ((await observe(i, false)) as Observation);
      const expected = (await observe(i, true)) as Observation;
      if (expected.state === "missing updates") throw Error("Update tracking unavailable");
      const note = compare(expected, actual, lesson.unordered);
      if (note)
        return result(i ? "sample" : "wrong", {
          table,
          note: i ? "Example passed. A protected dataset differs. Review boundary cases." : note,
        });
    }
    return result("passed", {
      table,
      note: "Example and protected behavior passed. Plan quality and design require separate review.",
    });
  } catch (e) {
    if (signal.aborted) return result("cancelled");

    if (author || phase === "init")
      return result("offline", {
        note: "Database initialization or trusted check unavailable. Retry.",
      });
    if (hidden)
      return result("sample", { note: "Example passed. A protected run did not complete." });
    const err = e as Error & { position?: string; code?: string };
    const tips: Record<string, string> = {
      "42803": "Group the selected expression or aggregate it.",
      "42703": "Check the column name and alias.",
      "23505": "A unique key already exists.",
      "57014": "Statement timed out. Reduce the work.",
    };
    return result("error", {
      note: [
        err.code,
        err.message?.slice(0, 350),
        err.position && "Character " + err.position,
        tips[err.code ?? ""],
      ]
        .filter(Boolean)
        .join(" · "),
    });
  }
}
