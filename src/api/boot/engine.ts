import { observeSessions } from "../persistence/observe.js";
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual, stripVTControlCharacters } from "node:util";
import { isolated } from "../postgres/container.js";
import { JavaContainer } from "../execution/sandbox.js";
import { validSource, type Result, type Job } from "../execution/contract.js";
import { startPeer } from "./peer.js";
import { send, ServiceFailure } from "./gateway.js";
import { driver, schema } from "./project.js";
import { seed, type Lab } from "./scenario.js";
import { data } from "./incidents.js";
import { labs, programs } from "./cases.js";
import { checkoutSeeds, safeRequest, type RequestSpec } from "./catalog.js";

// Use only independently read rows for the change summary. Keep previews bounded.
type Snapshot = Record<string, string | null>;
function changes(before: Snapshot, after: Snapshot) {
  const notes: string[] = [];
  for (const table of ["entries", "events", "lines"]) {
    if (before[table] === after[table]) continue;
    type Row = Record<string, string | number | boolean>;
    const map = (s: Snapshot) =>
      new Map((JSON.parse(s[table] ?? "[]") as Row[]).map((row) => [row.id, row]));
    const a = map(before),
      b = map(after);
    for (const key of new Set([...a.keys(), ...b.keys()])) {
      const old = a.get(key),
        current = b.get(key),
        name = table + "[" + JSON.stringify(key) + "]";
      if (!old || !current) notes.push(name + (old ? " removed" : " added"));
      else
        for (const [field, value] of Object.entries(current)) {
          if (old[field] !== value)
            notes.push(
              name + "." + field + " " + JSON.stringify(old[field]) + " → " + JSON.stringify(value),
            );
        }
      if (notes.length >= 4) break;
    }
  }
  return notes.length ? notes.slice(0, 4).join(" · ").slice(0, 300) : "No committed row changes";
}
export async function trial(
  job: Job,
  lab: Lab,
  hidden: boolean,
  signal: AbortSignal,
  browser?: (name: string, c: import("pg").Client, inspect:()=>Promise<import("pg").Client>, original:string[],restore:()=>Promise<void>,seedRows:unknown[]) => Promise<Result>,
): Promise<Result> {
  return isolated(
    process.env.CAREER_PG_IMAGE!,
    signal,
    async (open, name): Promise<Result> => {
      const c = await open("postgres"),
        password = randomUUID();
      const local = new AbortController(),
        stop = () => local.abort();
      signal.addEventListener("abort", stop, { once: true });
      let peer: Awaited<ReturnType<typeof startPeer>>;
      const integrated = checkoutSeeds.includes(lab.seed);
      let cachePeer: Awaited<ReturnType<typeof startPeer>>;
      let jvm: Promise<Result> | undefined;
      try {
        if (job.mode !== "compile") {
          if (integrated) cachePeer = await startPeer("redis", name, hidden, local.signal);
          peer = await startPeer(integrated ? "events" : lab.seed, name, hidden, local.signal);
        }
        const context = { key: randomUUID() };
        const extra = data(lab.seed, hidden);
        const withLines = extra.includes("table lines");
        await c.query(
          `revoke all on database postgres from public;
 revoke connect on database template1 from public;
 revoke create on schema public from public;
 create schema metrics;create extension pg_stat_statements schema metrics;
 create role learner login connection limit 4 password '` +
            password +
            `';
 grant connect on database postgres to learner;` +
            (browser && job.source.files["api/Migration.java"] ? "create schema delivery authorization learner;" : "")+
            schema +
            seed(hidden) +
            extra +
            (withLines ? "grant select on lines to learner;" : "") +
            `grant select,insert,update,delete on entries,events to learner;`,
        );
        const state = async () =>
          (
            await c.query(
              (withLines
                ? "select (select json_agg(l order by id) from lines l) lines, e.* from ("
                : "") +
                `select (select json_agg(e order by id) from entries e) entries,(select json_agg(e order by id) from events e) events` +
                (withLines ? ") e" : ""),
            )
          ).rows[0];

        const seedRows = browser && job.source.files["api/Migration.java"]
          ? (await c.query("select id,owner,amount,revision,active from entries order by id")).rows
          : [];
        const original = seedRows.map(x => x.id);
        const start = Date.now();
        signal.throwIfAborted();
        let restoring=false
        const launch=(version:Job,abort:AbortSignal)=>new JavaContainer(
          browser ? process.env.CAREER_BOOT_IMAGE! : process.env.CAREER_ORM_IMAGE!,
        ).persistence(
          version,
          password + "\n",
          abort,
          name,
          driver(job.mode === "custom", hidden ? 7 : 3, lab.seed, hidden).replace(
            "var password=",
            `System.setProperty("course.broker","${peer?.address ?? ""}");System.setProperty("course.key","${context.key}");var password=`,
          ),
        );
        const old=job.baseline
        if(old){
          const first=new AbortController()
          const initial=launch({...job,source:old},AbortSignal.any([signal,first.signal]))
          try{
            const ready=await send(name,{method:"GET",path:"/api/ticket",body:"",owner:"team-a",match:""},signal,true)
            if(ready.status!==200)return {status:"wrong",group:"Initial release health check"}
          }finally{first.abort();await initial}
        }
        jvm=launch(job,local.signal)
        const rollback=new AbortController()
        const restore=async()=>{
          if(!old||restoring)throw Error("Missing release")
          restoring=true
          // Simulate a failed release by stopping the actual changed JVM, retaining PostgreSQL.
          stop()
          await jvm
          signal.throwIfAborted()
          jvm=launch({...job,source:old},AbortSignal.any([signal,rollback.signal]))
        }
        const exited = jvm.then((result) => {
          const clean = (s?: string) =>
            s
              ? stripVTControlCharacters(s).replaceAll(password, "[credential]").slice(0, 4000)
              : undefined;
          return {
            status: browser && result.status==="memory" ? "infrastructure" : job.mode === "compile" && result.status === "ran" ? "compiled" : result.status,
            stdout: clean(result.stdout),
            stderr: clean(result.stderr),
          } as Result;
        });
        if (["compile", "custom"].includes(job.mode)) return await exited;
        const run = async (): Promise<Result> => {
          if (browser) return browser(name,c,()=>open("learner",password),original,restore,seedRows).finally(()=>rollback.abort());
          const grading = job.mode === "submit";
          const request: RequestSpec | undefined = grading
            ? undefined
            : JSON.parse(job.source.input);
          const steps = request
            ? [
                ...lab.steps(false).slice(0, request.setup ?? 0),
                { ...(lab.steps(false)[request.setup ?? 0] ?? lab.steps(false)[0]), request },
              ]
            : lab.steps(hidden);
          const sequence: string[] = [];
          let trace = "",
            stdout = "",
            startup = 0;
          for (const [i, p] of steps.entries()) {
            const previous = await state();
            await c.query("begin;" + (grading ? (p.post ?? "") : ""));
            const expected = await state();
            await c.query("rollback;select metrics.pg_stat_statements_reset()");
            const call = () => send(name, p.request, local.signal, i === 0, lab.seed, context, p);
            const observer = integrated && !p.broker ? cachePeer : peer;
            const beforePeer = observer ? await observer.inspect() : "";
            let overlap = false;
            if (p.parallel) await c.query("begin;lock table entries in access exclusive mode");
            const pending = Promise.all(p.parallel ? [call(), call()] : [call()]);
            if (p.parallel) {
              void pending.catch(() => {});
              for (let j = 0; j < 62; j++) {
                const waiters = await c.query(
                  "select count(distinct pid) from pg_locks where relation='entries'::regclass and not granted",
                );
                if (+waiters.rows[0].count >= 2) {
                  overlap = true;
                  break;
                }
                await new Promise((r) => setTimeout(r, 15));
              }
              await c.query("rollback");
            }
            const monitor = observeSessions(c, lab.seed === "pool");
            const replies = await pending.finally(monitor.stop);
            replies.sort((a, b) => a.status - b.status);
            const response = replies[0];
            let seen = observer ? await observer.inspect() : "";
            if (p.broker && peer)
              for (let retry = 0; retry < 5 && seen !== p.broker; retry++) {
                await new Promise((r) => setTimeout(r, 60));
                seen = await peer.inspect();
              }
            const offset = p.offset === undefined ? undefined : await peer?.offset();
            const cacheLabel = (sample: string) => {
              const [value, ttl] = sample.split(" :");
              return value === "$-1" ? "miss" : value + " (TTL " + ttl + " ms)";
            };
            const [cached, life] = seen.split(" :");
            const invalidCache =
              p.cache !== undefined &&
              (p.cache === null
                ? cached !== "$-1"
                : cached !== p.cache || !(+life > 0 && +life <= 60000));
            let observation = observer
              ? integrated && observer === cachePeer
                ? "Redis " + cacheLabel(beforePeer) + " → " + cacheLabel(seen)
                : (integrated ? "Kafka " : "Peer before → after: ") +
                  (beforePeer || "empty") +
                  " → " +
                  (seen || "empty")
              : p.parallel
                ? "Concurrent HTTP " +
                  replies.map((r) => r.status).join(" / ") +
                  " · simultaneous DB waits " +
                  (overlap ? "observed" : "unconfirmed")
                : "";
            if (offset !== undefined) {
              // Fresh single partition starts at zero. Unacknowledged records can
              // already have durable effects, as the interrupted call illustrates.
              const records = seen
                .split("\n")
                .filter((line) => line.startsWith("dispatch:")).length;
              observation +=
                " · notify offset " +
                (offset < 0 ? "unset" : offset) +
                " · unacknowledged " +
                Math.max(0, records - Math.max(0, offset));
            }
            if (!i) startup = response.readyMs;
            const actual = await state();
            const stats = (
              await c.query(
                "select left(query,450) sql,calls,rows from metrics.pg_stat_statements where userid='learner'::regrole order by calls desc limit 128",
              )
            ).rows;
            let mutations = 0, affected = 0, reads = 0,
              writes = 0,
              rollback = 0,
              commits = 0;
            const queries: string[] = [];
            for (const row of stats) {
              const sql = String(row.sql)
                .replace(/\/\*[\s\S]*?\*\/|--[^\n]*|'[^']*'/g, " ")
                .replace(/\s+/g, " ")
                .trim();
              if (/^rollback/i.test(sql)) rollback += +row.calls;
              if (/^commit/i.test(sql)) commits += +row.calls;
              if (
                !/\b(entries|events|lines)\b/i.test(sql) ||
                !/^(select|insert|update|delete|merge|with)\b/i.test(sql)
              )
                continue;
              if (/^(insert|update|delete|merge)\b/i.test(sql) ||
                  /^with\b.*\b(?:insert into|update [\w."]+ set|delete from|merge into)\b/i.test(sql)) {
                mutations += +row.calls;
                affected += +row.rows;
              }
              if (/^(select|with)/i.test(sql)) reads += +row.calls;
              else writes += +row.calls;
              queries.push(row.calls + " × " + sql + " · rows " + row.rows);
            }
            const show = (s: typeof previous) =>
              [s.entries, s.events, s.lines].filter(Boolean).join("\n");
            const group =
              offset !== p.offset
                ? "Consumer offset"
                : p.parallel &&
                    (!overlap || replies[1]!.status !== p.parallel || replies[1]!.body !== null)
                  ? "Concurrent outcome"
                  : p.broker && seen !== p.broker
                    ? peer?.address === "ok"
                      ? "Downstream calls"
                      : "Broker records"
                    : invalidCache
                      ? "Cache value or TTL"
                      : response.status !== p.status
                        ? "HTTP status"
                        : !isDeepStrictEqual(p.body, response.body)
                          ? "Response body"
                          : typeof p.body === "object" &&
                              p.body !== null &&
                              !response.headers["content-type"]?.includes("application/json")
                            ? "JSON content type"
                            : Object.entries(p.headers ?? {}).some(
                                  ([k, v]) => response.headers[k] !== v,
                                )
                              ? "Response header"
                              : !isDeepStrictEqual(expected, actual)
                                ? "Committed rows"
                                : p.max !== undefined &&
                                    ((p.max > 0 && reads === 0) || reads > p.max)
                                  ? "Read budget"
                                  : (p.minWrites !== undefined && mutations < p.minWrites) ||
                                      (p.affectedWrites !== undefined && affected !== p.affectedWrites)
                                    ? "Expected application writes"
                                  : p.rollback && !rollback
                                    ? "Rollback"
                                    : undefined;
            sequence.push(
              p.request.method +
                " " +
                p.request.path +
                " → " +
                response.status +
                " (" +
                response.ms +
                " ms) · " +
                reads +
                (reads === 1 ? " read / " : " reads / ") +
                writes +
                (writes === 1 ? " write" : " writes") +
                (observation ? " · " + observation.replaceAll("\n", ", ") : ""),
            );
            const failed = grading && !!group;
            if (!i || failed || !grading || observation || lab.seed === "cache") {
              stdout = [
                "HTTP " + response.status + " · " + response.ms + " ms",
                ...Object.entries(response.headers).map(([k, v]) => k + ": " + v),
                JSON.stringify(response.body, null, 2),
              ].join("\n");
              trace = [
                reads +
                  (reads === 1 ? " read" : " reads") +
                  " / " +
                  writes +
                  (writes === 1 ? " write" : " writes") +
                  " · commits " +
                  commits +
                  " · rollbacks " +
                  rollback,
                p.request.method + " " + p.request.path,
                changes(previous, actual),
                ...(monitor.report() ? [monitor.report()] : []),
                ...(integrated ? ["Order timeline", ...sequence] : []),
                ...(lab.seed === "cache" && sequence.length > 1
                  ? ["Public request sequence", ...sequence]
                  : []),
                "Build and socket readiness " +
                  startup +
                  " ms · elapsed " +
                  (Date.now() - start) +
                  " ms",
                ...(observation ? [observation] : []),
                ...queries.slice(0, 4),
                "Before",
                show(previous),
                "After",
                show(actual),
              ].join("\n");
            }
            if (failed && sequence.length > 1 && !integrated && lab.seed !== "cache")
              trace += "\n\nPublic request sequence\n" + sequence.join("\n");
            if (failed)
              return {
                status: "wrong",
                group,
                stdout: stdout.slice(0, 4096),
                trace: trace.slice(0, 4096),
              };
          }
          if (sequence.length > 1 && !integrated && lab.seed !== "cache")
            trace += "\n\nPublic request sequence\n" + sequence.join("\n");
          return {
            status: grading ? "accepted" : "ran",
            trace: trace.slice(0, 4096),
            stdout: stdout.slice(0, 4096),
          };
        };
        const result = await Promise.race([
          run().catch((error): Result =>
            error instanceof ServiceFailure
              ? {
                  status: "runtime",
                  stderr:
                    "No usable response from the local service. Check startup, request handling and response size.",
                }
              : { status: signal.aborted ? "cancelled" : "infrastructure" },
          ),
          exited.then((r) => restoring?new Promise<Result>(()=>{}):(r.status === "ran" ? { ...r, status: "runtime" as const } : r)),
        ]);
        if (!browser && result.trace && !hidden) {
          stop();
          const captured = await jvm;
          if (captured.stderr) result.stderr = captured.stderr;
        }
        for (const key of ["stdout", "stderr", "trace"] as const)
          if (result[key]) result[key] = result[key].replaceAll(password, "[credential]");
        return result;
      } finally {
        stop();
        signal.removeEventListener("abort", stop);
        await jvm?.catch(() => {});
        await Promise.all([peer?.remove(), cachePeer?.remove()]);
        await c.end();
      }
    },
    true,
  );
}
export async function execute(job: Job, signal: AbortSignal): Promise<Result> {
  const start = Date.now();
  try {
    const lab = labs.get(job.id.slice(4));
    if (!lab || !validSource(job.source) || job.runtime !== "spring") throw Error();
    if (job.mode === "run") {
      let valid = false;
      try {
        valid = safeRequest(JSON.parse(job.source.input));
      } catch {
        /* invalid input */
      }
      if (!valid)
        return { status: "wrong", group: "Use a local /api path and supported request fields" };
    }
    const sample = await trial(job, lab, false, signal);
    if (job.mode === "custom" && sample.status === "ran") {
      const checks = job.source.files["api/Checks.java"];
      const changed = checks !== programs.get(job.id)?.starter.files["api/Checks.java"];
      sample.group = changed ? "Edited test suite · practice" : "Provided test suite · practice";
      // Run edited tests only on a public repair starter. Never give student tests access to reference code.
      const mutation = programs.get("bug-" + lab.seed);
      if (
        changed &&
        mutation &&
        checks &&
        [
          "mvc",
          "testing",
          "validation",
          "errors",
          "transactions",
          "security-testing",
          "cache",
          "edits",
        ].includes(lab.seed)
      ) {
        const outcome = await trial(
          {
            ...job,
            source: {
              ...mutation.starter,
              files: { ...mutation.starter.files, "api/Checks.java": checks },
            },
          },
          lab,
          false,
          signal,
        );
        sample.group =
          outcome.status === "ran"
            ? "Edited tests also passed the defect"
            : outcome.status === "runtime"
              ? "Edited tests failed on the repair starter"
              : "Edited tests · defect comparison inconclusive";
      }
    }
    if (job.mode === "submit" && sample.status === "accepted") {
      const hidden = await trial(job, lab, true, signal);
      if (hidden.status !== "accepted")
        return {
          ...sample,
          status: ["infrastructure", "timeout", "cancelled", "memory", "output"].includes(
            hidden.status,
          )
            ? hidden.status
            : "wrong",
          group: "Protected API or database behavior",
          ms: Date.now() - start,
        };
    }
    return { ...sample, ms: Date.now() - start };
  } catch {
    return { status: signal.aborted ? "cancelled" : "infrastructure" };
  }
}
