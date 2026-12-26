import { assessment, assess, evaluateChecks } from "./assessment.js";
import { ledgerController } from "./ledger.js";
import { trial } from "../boot/engine.js";
import { send } from "../boot/gateway.js";
import { imports } from "../boot/project.js";
import { labs, programs } from "../boot/cases.js";
import type { Job } from "../execution/contract.js";
import type { Bridge, Frame } from "./provider.js";

// Only fixed Java paths cross into the isolated Spring sandbox. The browser
// can ask the gateway for a bounded method and path, never an origin or headers.
function ordered(path: string) {
  const idx = path.indexOf("?");
  if (idx < 0) return path;
  const fields = path.slice(idx + 1).split("&");
  const order = ["amount", "n", "v", "key"];
  const rank = (field: string) => order.indexOf(field.split("=")[0]);
  return (
    path.slice(0, idx + 1) + fields.sort((a, b) => rank(a) - rank(b)).join("&")
  );
}

export function controller(delta: number, min: number) {
  return (
    imports +
    `
@RestController
class Api {
 @Autowired JdbcTemplate db;
 @GetMapping("/api/stock")
 ResponseEntity<?> get(@RequestHeader(value="Authorization",defaultValue="") String token){
  if(!token.equals("Bearer practice-team-a"))return ResponseEntity.status(401).build();
  return ResponseEntity.ok(db.queryForMap("select amount as stock,revision from entries where id='A' and owner='team-a'"));
 }
 @PostMapping("/api/stock") @Transactional
 public ResponseEntity<Void> save(@RequestHeader(value="Authorization",defaultValue="") String token,@RequestParam int n,@RequestParam int v,@RequestParam String key){
  if(!token.equals("Bearer practice-team-a"))return ResponseEntity.status(401).build();
  if(n<1||n>100||!key.equals("R1"))return ResponseEntity.badRequest().build();
  var row=db.queryForMap("select amount,revision from entries where id='A' and owner='team-a' for update");
  var old=db.queryForList("select kind from events where id=?",String.class,key);
  if(!old.isEmpty())return ResponseEntity.status(old.get(0).equals("units"+n)?200:409).build();
  int amount=(int)row.get("amount")+n*` +
    delta +
    `;
  if(amount<` +
    min +
    `||amount>100)return ResponseEntity.status(422).build();
  if(v!=(int)row.get("revision"))return ResponseEntity.status(409).build();
  db.update("update entries set amount=?,revision=revision+1 where id='A'",amount);
  db.update("insert into events values(?,?)",key,"units"+n);
  return ResponseEntity.status(201).build();
 }
}`
  );
}
export async function withService(
  job: Job,
  signal: AbortSignal,
  run: (hidden: boolean, bridge: Bridge) => Promise<Frame>,
): Promise<Frame> {
  const overlap = job.id === "ui-overlap";
  const ledger = overlap || job.id === "ui-ledger";
  const recover = job.id === "ui-uncertain" || job.id === "ui-abort";
  const delta = job.id === "ui-return" ? 1 : -1;
  const files = {
    ...programs.get("web-mvc")!.reference,
    "api/Api.java": ledger
      ? imports +
        (overlap
          ? ledgerController.replace(
              '@PostMapping("/api/session")',
              `
 private final java.util.concurrent.atomic.AtomicBoolean retry=new java.util.concurrent.atomic.AtomicBoolean();
 @GetMapping("/api/summary")
 ResponseEntity<?> summary(jakarta.servlet.http.HttpSession s){
 if(s.getAttribute("customer")==null)return ResponseEntity.status(401).build();
 if(!retry.getAndSet(true))return ResponseEntity.status(503).build();
 return ResponseEntity.ok(db.queryForMap("select count(*) as count from entries where owner=? and active",s.getAttribute("customer")));
 }
 @PostMapping("/api/session")`,
            )
          : ledgerController)
      : controller(delta, job.id === "ui-reserve" ? 5 : 0),
  };
  const project = Object.hasOwn(job.source.files, "Api.java");
  if (assessment(job.id) && (!project || !job.source.files["Checks.json"]))
    return { status: "wrong", group: "Keep all delivery files" };
  if (project) {
    for (const f of [
      "Api.java",
      "Entry.java",
      "Entries.java",
      "Migration.java",
    ]) {
      if (!job.source.files[f]?.trim())
        return { status: "wrong", group: "Complete " + f };
      Object.assign(files, { ["api/" + f]: job.source.files[f] });
    }
  }
  const api: Job = {
    ...job,
    baseline: undefined,
    id: "web-mvc",
    runtime: "spring",
    source: { files, input: "" },
    mode: "run",
  };
  if (job.baseline && job.mode === "submit") {
    const previous = { ...files };
    for (const f of [
      "Api.java",
      "Entry.java",
      "Entries.java",
      "Migration.java",
    ])
      Object.assign(previous, { ["api/" + f]: job.baseline.files[f] });
    api.baseline = { files: previous, input: "" };
  }
  const once = async (hidden: boolean) => {
    const outcome = await trial(
      api,
      labs.get("mvc")!,
      hidden,
      signal,
      async (name, c, inspect, original, restore, seedRows) => {
        if (assessment(job.id))
          return assess(job, hidden, signal, name, c, inspect, run, restore, seedRows);
        // Inspect catalog metadata only. Never run learner SQL on the observer connection.
        async function migrated() {
          if (!project) return true;
          const result = await c.query(
            "select 1 from pg_catalog.pg_class t join pg_catalog.pg_namespace n on n.oid=t.relnamespace join pg_catalog.pg_constraint k on k.conrelid=t.oid where n.nspname='delivery' and t.relname='reconciliation' and t.relkind='r' and k.contype='p'",
          );
          if (result.rowCount !== 1 || !original.length) return false;
          // Never access project-owned objects with the bootstrap role.
          const audit = await inspect();
          try {
            const ids = async () =>
              (
                await audit.query(
                  "select id from only delivery.reconciliation order by id limit 101",
                )
              ).rows.map((r) => r.id);
            const before = await ids();
            if (!original.every((id) => before.includes(id))) return false;
            await audit.query(
              "begin; set local lock_timeout='1s'; alter table delivery.reconciliation add column verification_probe integer",
            );
            try {
              await audit.query("select 1 / 0");
              return false;
            } catch (err) {
              if ((err as { code?: string }).code !== "22012") return false;
            }
            await audit.query("rollback");
            const columns = await audit.query(
              "select 1 from information_schema.columns where table_schema='delivery' and table_name='reconciliation' and column_name='verification_probe'",
            );
            return (
              !columns.rowCount &&
              JSON.stringify(before) === JSON.stringify(await ids())
            );
          } catch {
            return false;
          } finally {
            await audit.end();
          }
        }
        if (ledger) {
          const session: { cookie?: string } = {};
          if (
            (
              await send(
                name,
                {
                  method: "GET",
                  path: "/api/receipts?page=0",
                  body: "",
                  owner: "",
                  match: "",
                },
                signal,
                true,
              )
            ).status !== 401
          )
            throw Error();
          const calls: string[] = [];
          const result = await run(hidden, async (method, rawPath) => {
            const path = ordered(rawPath);
            const allowed = overlap
              ? (method === "POST" && path === "/api/session") ||
                (method === "GET" &&
                  [
                    "/api/summary",
                    "/api/receipts?page=0",
                    "/api/receipts?page=1",
                  ].includes(path))
              : (path === "/api/session" &&
                  ["POST", "DELETE"].includes(method)) ||
                (method === "GET" &&
                  /^\/api\/receipts\?page=[012]$/.test(path)) ||
                (method === "POST" &&
                  /^\/api\/receipts\?amount=\d{1,5}$/.test(path)) ||
                (method === "PUT" &&
                  /^\/api\/receipts\?amount=\d{1,5}&v=\d{1,3}$/.test(path));
            if (!allowed) return { status: 403, body: null };
            const request = { method, path, body: "", owner: "", match: "" };
            const r = await send(name, request, signal, false, "mvc", session, {
              request,
              status: 200,
              body: null,
              session: "reuse",
            });
            calls.push(method + " " + r.status);
            return { status: r.status, body: r.body ?? null };
          });
          if (
            job.mode === "custom" ||
            !["accepted", "sample"].includes(result.status)
          )
            return result;
          if (overlap) {
            const n = (
              await c.query(
                "select count(*)::int n from entries where owner='team-a' and active",
              )
            ).rows[0].n;
            if (
              Number(n) !== 2 ||
              calls.join() !== "POST 204,GET 503,GET 200,GET 200,GET 200"
            )
              return {
                status: "wrong",
                group: "Summary retry and read isolation",
                trace: hidden
                  ? undefined
                  : result.trace + "\nPostgreSQL · visible receipts " + n,
              };
            return {
              ...result,
              trace: result.trace + "\nPostgreSQL · two visible receipts",
            };
          }
          const row = (
            await c.query(
              "select amount,revision from entries where id='R1' and owner='team-a'",
            )
          ).rows[0];
          if (
            !(await migrated()) ||
            Number(row?.amount) !== (hidden ? 77 : 32) ||
            Number(row?.revision) !== 1 ||
            !["POST 201", "PUT 200", "DELETE 204", "GET 401"].every((code) =>
              calls.includes(code),
            )
          )
            return {
              status: "wrong",
              group: "Receipt owner, amount, version or expiry",
            };
          return {
            ...result,
            trace:
              result.trace +
              "\nPostgreSQL · R1 at revision 1 · tenant team-a" +
              (project && job.source.files["Checks.json"]
                ? "\n" +
                  evaluateChecks(job.source.files["Checks.json"], {
                    rendered: true,
                    created: calls.includes("POST 201"),
                    expired: calls.includes("GET 401"),
                    amount: Number(row.amount),
                    revision: Number(row.revision),
                  })
                : ""),
          };
        }
        const request = async (
          method: string,
          path: string,
          owner = "team-a",
          ready = false,
        ) =>
          send(
            name,
            { method, path, body: "", owner, match: "" },
            signal,
            ready,
          );
        if ((await request("GET", "/api/stock", "", true)).status !== 401)
          throw Error();
        const statuses: number[] = [];
        let conflict = false;
        const result = await run(hidden, async (method, rawPath) => {
          const path = ordered(rawPath);
          if (!(
            (method === "GET" && path === "/api/stock") ||
            (method === "POST" &&
              /^\/api\/stock\?n=\d{1,3}&v=\d{1,3}&key=R1$/.test(path))
          ))
            return { status: 403, body: null };
          if (method === "POST" && !conflict && !recover) {
            conflict = true;
            await c.query("update entries set revision=1 where id='A'");
          }
          const response = await request(method, path);
          if (method === "POST") statuses.push(response.status);
          return { status: response.status, body: response.body ?? null };
        });
        if (
          job.mode === "custom" ||
          !["accepted", "sample"].includes(result.status)
        )
          return result;
        const {
          rows: [r],
        } = await c.query(
          "select amount,revision,(select count(*)::int from events) effects,(select kind from events where id='R1') kind from entries where id='A'",
        );
        const n = hidden && !recover ? 4 : 2;
        if (
          !(await migrated()) ||
          Number(r.amount) !== (hidden ? 70 : 30) + delta * n ||
          Number(r.revision) !== (recover ? 1 : 2) ||
          Number(r.effects) !== 1 ||
          r.kind !== "units" + n ||
          statuses.join() !==
            (recover
              ? job.id === "ui-abort"
                ? "201"
                : "201,200"
              : (job.id === "ui-reserve" ? "422," : "") + "409,201,200")
        )
          return {
            status: "wrong",
            group: "Committed stock, conflict or replay",
          };
        let recovery = "";
        if (project && job.id === "ui-uncertain") {
          const session: { cookie?: string } = {};
          const older = async (method: string, path: string) => {
            const request = { method, path, body: "", owner: "", match: "" };
            return send(name, request, signal, false, "mvc", session, {
              request,
              status: 200,
              body: null,
              session: "reuse",
            });
          };
          const page = "/api/receipts?page=0";
          const anonymous = await older("GET", page);
          const login = await older("POST", "/api/session");
          const row = await older("GET", page);
          const logout = await older("DELETE", "/api/session");
          const expired = await older("GET", page);
          if (
            anonymous.status !== 401 ||
            login.status !== 204 ||
            row.status !== 200 ||
            !Array.isArray(row.body) ||
            row.body.length !== 1 ||
            row.body[0]?.id !== "A" ||
            row.body[0]?.amount !== Number(r.amount) ||
            logout.status !== 204 ||
            expired.status !== 401
          )
            return {
              status: "wrong",
              group:
                "Previous receipt client lost scoped access or reads stale data",
            };
          recovery =
            "\nOriginal receipt session read the committed balance and expired";
        }
        if (project && job.id === "ui-return") {
          const summary = await request("GET", "/api/summary");
          const body = summary.body as Record<string, unknown> | null;
          if (
            summary.status !== 200 ||
            body?.available !== Number(r.amount) ||
            body?.credited !== n ||
            body?.receipts !== 1 ||
            (await request("GET", "/api/summary", "")).status !== 401
          )
            return {
              status: "wrong",
              group: "Return reconciliation or summary authorization",
            };
          recovery = "\nReturn summary matched committed stock and one credit";
        }
        if (project && job.mode === "submit" && job.id === "ui-reserve") {
          // Fault after the stock write, in a disposable second transaction.
          await c.query(
            "delete from events; alter table events add constraint stop_dispatch check(false)",
          );
          const response = await request("POST", "/api/stock?n=1&v=2&key=R1");
          const after = (
            await c.query(
              "select amount,revision,(select count(*)::int from events) effects from entries where id='A'",
            )
          ).rows[0];
          if (
            response.status < 400 ||
            after?.amount !== r.amount ||
            after?.revision !== r.revision ||
            Number(after?.effects) !== 0
          )
            return {
              status: "wrong",
              group: "Failed dispatch changed committed stock",
            };
          await c.query("alter table events drop constraint stop_dispatch");
          const retried = await request("POST", "/api/stock?n=1&v=2&key=R1");
          const restored = (
            await c.query(
              "select amount,revision,(select count(*)::int from events) effects from entries where id='A'",
            )
          ).rows[0];
          if (
            retried.status !== 201 ||
            Number(restored?.amount) !== Number(r.amount) - 1 ||
            Number(restored?.revision) !== 3 ||
            Number(restored?.effects) !== 1
          )
            return {
              status: "wrong",
              group: "Recovery after dispatch failure",
            };
          recovery =
            "\nForced dispatch failure · stock unchanged · retry committed once";
        }
        return {
          ...result,
          trace:
            result.trace +
            recovery +
            "\nPostgreSQL · stock " +
            r.amount +
            " · revision " +
            r.revision +
            " · one receipt" +
            (project && job.source.files["Checks.json"]
              ? "\n" +
                evaluateChecks(job.source.files["Checks.json"], {
                  rendered: true,
                  stock: Number(r.amount),
                  revision: Number(r.revision),
                  events: Number(r.effects),
                  created: statuses.includes(201),
                  replay: statuses.includes(200),
                  ...(job.id === "ui-reserve" ? { rollback: true } : {}),
                  ...(job.id === "ui-uncertain" ? { compatible: true } : {}),
                })
              : ""),
        };
      },
    );
    return outcome;
  };
  const visible = await once(false);
  if (job.mode === "submit" && visible.status === "accepted") {
    const other = await once(true);
    if (other.status !== "accepted")
      return {
        ...visible,
        status: other.status,
        group: assessment(job.id)
          ? "Protected ticket scenario"
          : ledger
            ? "Protected receipt scenario"
            : "Protected stock scenario",
      };
  }
  if (assessment(job.id)) return visible;
  return project && visible.status === "accepted"
    ? {
        ...visible,
        trace:
          "Connected project v1 · backfill and DDL rollback checked\n" +
          visible.trace,
      }
    : visible;
}
