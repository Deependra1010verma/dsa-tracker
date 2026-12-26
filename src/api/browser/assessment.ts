import type { Spec } from "../execution/java.js";
import type { Job, Result } from "../execution/contract.js";
import type { Bridge, Frame } from "./provider.js";
import { send } from "../boot/gateway.js";
import type { Client } from "pg";

export const assessment = (id: string) =>
  id === "ui-intake" || id === "ui-routing";
export function assignment(id: string): Spec {
  const change = id === "ui-routing";
  return {
    brief:
      "Dispatch desk · GET /api/ticket returns {state:'Open',urgency:0} initially. Display T7 · Open. Input Urgency and button Escalate POST /api/escalate?n=N. For invalid 0 show Invalid urgency (422). Accept 1–3 (201), display T7 · Escalated N using the actual number. Retry repeats the request (200), show Already escalated. Require Authorization Bearer practice-team-a on every call, otherwise 401. Persist exactly one events row (id T7, kind urgentN) and change entries A revision from 0 to 1 atomically. GET must read durable state. Preserve amounts and unrelated rows. Make migrations safe to repeat." +
      (change
        ? " Customer change · Preserve the original API. Add a queue text column to delivery.reconciliation. Backfill A as standard. Set A to rapid for urgency 3 or standard otherwise. Check queue must GET /api/queue and display its label field, Rapid desk or Standard desk. The previous binary must restart without resetting work."
        : ""),
    format:
      'Use package api. Spring Boot and a seeded PostgreSQL database are supplied. Entry maps entries (id and owner strings, integer amount and revision, boolean active). Create delivery.reconciliation with text primary key id and backfill entries IDs. Write executable assertions in Checks.json as a JSON object mapping observations to expected values. Available names are anonymous, invalid, create, replay (HTTP status), events, revision (counts), rendered (boolean), rollback (boolean), and for the change queue (standard for public input), compatible (boolean). Example syntax { "anonymous": 401 }. Use the public urgency 2. Submit runs the browser and server. Add operator notes in Runbook.md.',
    starter: {
      files: {
        "Solution.tsx": "export default function Solution(){return <main/>}",
        "style.css": "",
        "index.html": '<main id="root"></main>',
        "Api.java": "package api;",
        "Entry.java": "package api;",
        "Entries.java": "package api;",
        "Migration.java": "package api;",
        "Checks.json": "{}",
        "Runbook.md": "",
      },
      input: "",
    },
    reference: {},
    hints: [],
    checks: [],
    driver: "",
    sample: ["T7", "Escalated"],
  };
}
type Facts = Record<string, string | number | boolean>;
export function evaluateChecks(
  text: string,
  facts: Facts,
  defects: Facts = {},
) {
  let plan: unknown;
  try {
    plan = JSON.parse(text);
  } catch {
    return "Invalid Checks.json";
  }
  if (!plan || typeof plan !== "object" || Array.isArray(plan))
    return "Expected an assertion object";
  const keys = Object.keys(facts);
  const cases = Object.entries(plan);
  const matches = (seen: Facts) =>
    cases.every(([k, v]) => Object.hasOwn(seen, k) && seen[k] === v);
  if (!matches(facts))
    return "Healthy run rejected. Review the assertion names, types and expected values.";
  const broken = Object.entries(defects);
  const tested = broken.filter(
    ([k, v]) => !matches({ ...facts, [k]: v }),
  ).length;
  const live = broken.length
    ? "Live defects detected " + tested + "/" + broken.length + " · "
    : "";
  const caught = keys.filter(
    (k) =>
      !matches({
        ...facts,
        [k]:
          typeof facts[k] === "boolean"
            ? !facts[k]
            : typeof facts[k] === "number"
              ? Number(facts[k]) + 1
              : "wrong",
      }),
  );
  return (
    live +
    "Assertions caught " +
    caught.length +
    "/" +
    keys.length +
    " altered observations" +
    (caught.length === keys.length && tested === broken.length
      ? " · complete"
      : " · missing " + keys.filter((k) => !caught.includes(k)).join(", "))
  );
}
export async function assess(
  job: Job,
  hidden: boolean,
  signal: AbortSignal,
  name: string,
  c: Client,
  inspect: () => Promise<Client>,
  run: (h: boolean, b: Bridge) => Promise<Frame>,
  restore: () => Promise<void>,
  seedRows: unknown[],
): Promise<Result> {
  const changed = job.id === "ui-routing",
    n = hidden ? 3 : 2;
  const call = (
    method: string,
    path: string,
    ready = false,
    owner = "team-a",
  ) => send(name, { method, path, owner, match: "", body: "" }, signal, ready);
  const failed = (group: string): Result => ({ status: "wrong", group });
  const anonymous = (await call("GET", "/api/ticket", true, "")).status;
  const observed: Facts = { anonymous };
  if (
    anonymous !== 401 ||
    (await call("POST", "/api/escalate?n=2", false, "")).status !== 401
  )
    return failed("Access boundary");
  const state = async () =>
    (
      await c.query(
        "select id,owner,amount,revision,active from entries order by id",
      )
    ).rows;
  const original = await state();
  if (JSON.stringify(original) !== JSON.stringify(seedRows))
    return failed(
      "Preserve the seeded records during startup and denied requests",
    );
  const migration = await c.query(
    "select 1 from pg_catalog.pg_class t join pg_catalog.pg_namespace n on n.oid=t.relnamespace join pg_catalog.pg_constraint k on k.conrelid=t.oid where n.nspname='delivery' and t.relname='reconciliation' and t.relkind='r' and k.contype='p'",
  );
  if (migration.rowCount !== 1) return failed("Check reconciliation keys");
  if (changed) {
    const audit = await inspect();
    try {
      const backfill = await audit.query(
        "select queue from only delivery.reconciliation where id='A' limit 2",
      );
      if (backfill.rowCount !== 1 || backfill.rows[0].queue !== "standard")
        return failed("Check the queue backfill before receiving requests");
    } catch {
      return failed("Check the migration");
    } finally {
      await audit.end();
    }
  }
  const initial = await call("GET", "/api/ticket");
  if (
    initial.status !== 200 ||
    (initial.body as { state?: string })?.state !== "Open" ||
    !original.some((x) => x.id === "A" && Number(x.revision) === 0)
  )
    return failed("Read the open ticket before writing");
  const count = async () =>
    Number((await c.query("select count(*) n from events")).rows[0].n);
  if (job.mode === "submit") {
    await c.query("alter table events add constraint outage check(false)");
    const rejected = await call("POST", "/api/escalate?n=2");
    observed.rollback =
      rejected.status >= 400 &&
      JSON.stringify(original) === JSON.stringify(await state()) &&
      (await count()) === 0;
    await c.query("alter table events drop constraint outage");
    if (!observed.rollback)
      return failed("Failed escalation left partial state");
  }
  const statuses: number[] = [];
  const result = await run(hidden, async (method, path) => {
    if (!(
      (method === "GET" &&
        (path === "/api/ticket" || (changed && path === "/api/queue"))) ||
      (method === "POST" && /^\/api\/escalate\?n=[0-3]$/.test(path))
    ))
      return { status: 403, body: null };
    const r = await call(method, path);
    if (method === "POST") statuses.push(r.status);
    return { status: r.status, body: r.body ?? null };
  });
  if (job.mode !== "submit" || result.status !== "accepted") return result;
  if (process.env.NODE_ENV === "test")
    (await import("node:diagnostics_channel"))
      .channel("careeros.test.exercise")
      .publish({ name, phase: "verification" });
  const final = await state(),
    events = await count();
  const expected = original.map((x) =>
    x.id === "A" ? { ...x, revision: "1" } : x,
  );
  if (
    statuses.join() !== "422,201,200" ||
    events !== 1 ||
    JSON.stringify(final) !== JSON.stringify(expected) ||
    (await c.query("select kind from events where id='T7'")).rows[0]?.kind !==
      "urgent" + n
  )
    return failed("Validate, commit once and preserve the other tickets");
  Object.assign(observed, {
    invalid: statuses[0],
    create: statuses[1],
    replay: statuses[2],
    events,
    revision: 1,
    rendered: true,
  });
  const committed = await call("GET", "/api/ticket");
  if (
    committed.status !== 200 ||
    (committed.body as { urgency?: number })?.urgency !== n
  )
    return failed("Read committed urgency");
  const defects: Facts = {};
  if (!hidden) {
    // An intentionally faulty gateway forwards an anonymous read with a service identity.
    defects.anonymous = (
      await call("GET", "/api/ticket", false, "team-a")
    ).status;
    // A duplicate writer uses a second key. Observe both records and roll back the fixture.
    await c.query("begin");
    try {
      await c.query(
        "insert into events(id,kind) select 'duplicate',kind from events where id='T7'",
      );
      defects.events = await count();
    } finally {
      await c.query("rollback");
    }
  }
  const reader = await inspect();
  try {
    const rows = (
      await reader.query(
        "select id" +
          (changed ? ",queue" : "") +
          " from only delivery.reconciliation order by id limit 100",
      )
    ).rows;
    if (
      JSON.stringify(rows.map((x) => x.id)) !==
      JSON.stringify(original.map((x) => x.id))
    )
      return failed("Reconcile all IDs");
    if (changed) {
      observed.queue = rows.find((x) => x.id === "A")?.queue;
      if (
        observed.queue !== (hidden ? "rapid" : "standard") ||
        (await call("GET", "/api/queue", false, "")).status !== 401
      )
        return failed("Queue assignment or scope");
    }
  } catch {
    return failed("Check the migration");
  } finally {
    await reader.end();
  }
  if (changed) {
    const queue = await call("GET", "/api/queue");
    if (
      queue.status !== 200 ||
      (queue.body as { label?: string })?.label !==
        (hidden ? "Rapid desk" : "Standard desk")
    )
      return failed("Queue read disagrees with persisted state");
    await restore();
    const read = await call("GET", "/api/ticket", true);
    if (
      read.status !== 200 ||
      (read.body as { urgency?: number })?.urgency !== n ||
      JSON.stringify(final) !== JSON.stringify(await state()) ||
      (await count()) !== 1 ||
      (await c.query("select kind from events where id='T7'")).rows[0]
        ?.kind !==
        "urgent" + n
    )
      return failed("Old release could not read the recovered ticket");
    observed.compatible = true;
  }
  return {
    ...result,
    trace:
      "Connected project v1 · ticket T7 · transaction rollback verified\n" +
      result.trace +
      (changed ? "\nPrevious service restored · ticket preserved" : "") +
      "\n" +
      evaluateChecks(job.source.files["Checks.json"], observed, defects),
  };
}
