import { api } from "../../utils/storageUtils";
import { useEffect, useState } from "react";
import { useDraft, type View, type Save } from "./shared";
import { Lessons } from "./FieldLessons";
import { Coding } from "../code/Launch";
import { SqlLaunch } from "../postgres/Launch";
import "./fieldwork.css";
const root = "#career/projects/fde";
const labFor: Record<string, string> = {
  dispatch: "escalate",
  inventory: "checkout",
  receipts: "replay",
  operations: "report",
  logistics: "relay",
  support: "access",
  migration: "merge",
  billing: "grain",
  search: "freshness",
  orders: "cascade",
  sync: "integrate",
};
const rubric = [
  "Can the recipient correct an assumption without approving the whole scope? Check each missed fact in the customer record.",
  "Did you state a baseline, a numeric target and who can veto the release?",
  "Can another engineer identify the system of record and test the rejected alternative?",
  "Can a teammate reproduce the result with the same inputs? Label any check you only predicted.",
  "Does the evidence rule out a second plausible cause? Separate containment from the durable repair.",
  "Compare your original and revised plans. Which old client still works? Give the next update time even if recovery remains uncertain.",
  "Did you demonstrate a failure as well as the happy path? Replace jargon with a customer consequence.",
  "Could a new on-call engineer reverse this release and verify the recovered data without contacting you?",
  "Which assumption from your original design fails here? Name a falsifying test.",
];
const steps = [
  [
    "Discover",
    "Ask at least two questions. Write a recap email naming the decision owner, current pain, desired workflow, one assumption and an open question.",
    "Ask for a failed example and its cost. Kis ka kaam rukta hai?",
  ],
  [
    "Define",
    "Send a short proposal. Agree on scope, budget, deadline, success metric and one explicit exclusion. Give a testable acceptance example.",
    "Separate must-have from later. Include one privacy constraint.",
  ],
  [
    "Design",
    "Write an architecture decision record. Specify the contract, identity, storage boundary, retry behavior and a rejected alternative. Estimate latency or cost.",
    "Trace one row across each handoff. Identify who can read it.",
  ],
  [
    "Build",
    "Implement the smallest useful slice. Attach a mapping or code excerpt and describe how the customer inspects loading, errors and recovery. Record what remains untested.",
    "Start with input validation, then a durable write and a scoped read.",
  ],
  [
    "Test",
    "File an incident report. Separate symptoms, severity and customer impact from evidence, likely cause, correction and a regression test. Include expected and observed state.",
    "Follow one request across layers. What evidence could disprove your theory?",
  ],
  [
    "Handle change",
    "Revise your original design. Implement the adapter or repair and include a patch excerpt. Test old and new behavior. Write a customer update with impact and next check-in.",
    "List affected readers, migrations and rollback conditions.",
  ],
  [
    "Demonstrate",
    "Write a demo script. Show one successful workflow and a failure, compare persisted results to the agreed target and explain the trade-off in plain English.",
    "Start with the business outcome. Distinguish estimates from measured results.",
  ],
  [
    "Review",
    "Hand over the release. Give an executive summary, deploy and recovery steps, alerts, support owner and a technical defense of one decision. What would change at ten times the volume?",
    "Tell the story as problem, decision, evidence and residual risk.",
  ],
  [
    "Delayed transfer",
    "Work independently. Clarify the rule, draft the implementation, test a failure and explain how you would verify recovery.",
    "",
  ],
];
type Props = { v: View; save: Save; client: string };
type Brief = View["field"][number];
function Library({ v }: { v: View }) {
  const rows = v.field,
    active = Object.entries(v.engagements ?? {})
      .filter(([, r]) => r.notes.length < 8 || (r.notes.length === 8 && r.due! <= v.serverNow))
      .sort((a, b) => b[1].updated.localeCompare(a[1].updated))[0];
  const next =
    rows.find((x) => x.id === active?.[0]) ??
    rows.find((x) => x.id !== "dispatch" && !v.engagements?.[x.id]);
  const list = (labs: boolean) =>
    rows
      .filter((x) => x.id !== "dispatch" && !!x.labs === labs)
      .map((x) => {
        const r = v.engagements?.[x.id];
        return (
          <section className="ps-roadmap-row" key={x.id}>
            <h3>
              <a href={root + "/" + x.id}>{x.title}</a>
            </h3>
            <p>{r ? (steps[r.notes.length]?.[0] ?? "Reviewed") : x.brief}</p>
          </section>
        );
      });
  return (
    <>
      <section className="career-lead">
        <small>Project Studio · Advanced pathway</small>
        <h2>Customer engagements</h2>
        <p>
          Turn a customer problem into a tested delivery. Start after the{" "}
          <a href="#career/projects/receipts">receipt capstone</a> and a React API workflow.
        </p>
        {next && (
          <a className="ps-main" href={root + "/" + next.id}>
            {v.engagements?.[next.id] ? "Continue" : "Start"} · {next.title}
          </a>
        )}
      </section>
      <details>
        <summary>Before you start · 2027 and 2030</summary>
        <p>
          For 2027, focus on Java, DSA, SQL, Spring Boot, CS fundamentals, machine coding and LLD.
          Build a small backend project and practice explaining your decisions. Start by tracing a
          scoped transaction in PostgreSQL and recovering a failed API call.{" "}
          <a href="#learn/topic/frontend:api-recovery/overview">Review API recovery</a>.
        </p>
        <p>
          For longer-term growth, add architecture, distributed systems, production ownership and
          cloud. Applied AI and FDE build on those skills. When you are ready, take one engagement
          through a requirement change, defend it and return for independent practice a week later.
        </p>
      </details>
      <Lessons />
      <p>
        <a href={root + "/dispatch"}>Independent assessment · support escalation desk</a>
      </p>
      <h3>Delivery with runnable labs</h3>
      {list(true)}
      <details>
        <summary>Seven guided investigations</summary>
        {list(false)}
      </details>
    </>
  );
}
function Desk({ record, set }: { record: Brief; set: (record: Brief) => void }) {
  const [offline, warn] = useState(false);
  const update = async () => {
    try {
      set((await api<View>("/api/career")).field.find((b) => b.id === "dispatch")!);
      warn(false);
    } catch {
      warn(true);
    }
  };
  const [first, change] = record.stack;
  const revised = first.verified && !!record.change;
  return (
    <div>
      {change.linked && <p>Handover linked to a verified release in submission history.</p>}
      <p>
        Implement the service and client together. Put assertions in Checks.json. Keep migrations
        safe to run more than once. Submit to exercise both layers.
      </p>
      <Coding only={revised ? "ui-routing" : "ui-intake"} onReturn={update} />
      {revised && (
        <details>
          <summary>Original version</summary>
          <Coding only="ui-intake" onReturn={update} />
        </details>
      )}
      {offline && <button onClick={update}>Refresh evidence</button>}
      {record.stack.map(
        (x, i) =>
          x.verified && (
            <p key={i}>
              {i ? "Change and restored service" : "Application"} ·{" "}
              {x.current ? "matching source" : "historical pass"} ·{" "}
              {x.current
                ? x.independent
                  ? "unassisted pass recorded"
                  : "assisted"
                : "resubmit to verify changes"}{" "}
              · {x.effective ? "test assertions complete" : "check test coverage"}
            </p>
          ),
      )}
      <details>
        <summary>Operator handover · {change.handover}/8 sections</summary>
        <p>
          In Runbook.md write one line per heading with an em dash and at least ten characters of
          detail. Submit again to bind the document to a passing release.
        </p>
        <pre>
          {[
            "Setup",
            "Architecture",
            "API",
            "Health",
            "Limitations",
            "Incident",
            "Rollback",
            "Customer",
          ]
            .map((x) => x + " — ")
            .join("\n")}
        </pre>
        <p>
          Include configuration, recovery trigger and verification. Only heading coverage is
          checked. Review the accuracy and plain-English customer update with an operator.
        </p>
      </details>
    </div>
  );
}
function Labs({ c }: { c: Brief }) {
  const [latest, update] = useState(c);
  const { evidence: rows, stack } = latest;
  const [failure, warn] = useState(false);
  async function refresh() {
    try {
      const fresh = await api<View>("/api/career");
      update(fresh.field.find((x) => x.id === c.id)!);
      warn(false);
    } catch {
      warn(true);
    }
  }
  return (
    <details>
      <summary>Implementation labs and evidence</summary>
      {c.stack.length > 0 && (
        <>
          <h3>Deliver one connected project</h3>
          <p>
            Open the browser lab below and choose Connected delivery → Add project files. Keep your
            Java and React in this notebook. Submit, then use Apply changed constraints. Inspect the
            failing trace before repairing the service. Record impact, evidence, prevention and an
            English handover.
          </p>
          <p lang="hi-Latn">
            Pehle failed request aur database ka result milao. Phir fix ko dobara test karo.
          </p>
          {stack.map((x, i) => (
            <p key={i}>
              {["Original stack", "Customer change", "Delayed exercise"][i]} ·{" "}
              {x.verified ? (x.current ? "Passed" : "Historical pass") : "No connected pass"}
              {x.verified ? (x.independent ? " · unassisted pass recorded" : " · assisted") : ""}
            </p>
          ))}
          <details>
            <summary>Acceptance and handover</summary>
            <ol>
              <li>
                Save the original implementation. Compare the browser actions, response codes and
                committed rows. Preserve the history entry.
              </li>
              <li>
                Describe the change before editing. Backfill every initial ID and verify older
                clients. Add a failed-write case and a repeat request to your test plan.
              </li>
              <li>
                Investigate symptoms, customer impact, observations, cause, repair, verification and
                prevention. Include a redacted trace.
              </li>
              <li>
                In Runbook.md write setup, an acceptance example, a known limit, a rollback trigger
                and the next owner. Rehearse answering “Why can we trust this after a retry?”
              </li>
            </ol>
          </details>
          <p>
            These are individual checks. A complete independent delivery requires separate review of
            the migration, recovery and handover.
          </p>
        </>
      )}
      <p>
        {c.id === "inventory"
          ? "Reserve the last units under contention. Compare ORM and service commits, then prove in React that refreshing after a 409 and retrying an uncertain write leaves one receipt."
          : c.id === "receipts"
            ? "Trace the merchant key from the Java ledger through import, rollback and session expiry. Capture the 422, successful edit and a scoped database read."
            : "Reconcile a missing row. Page through results and exercise a malformed envelope. Compare what the operator sees with the persisted receipt count."}
      </p>
      <p>
        Work through the linked contracts in order. Map the customer fields to each lab fixture.
        Compare API responses with committed rows. Then take the changed assignment inside the
        workspace and revisit when due.
      </p>
      <p>
        Separate sandboxes share saved source by exercise. The browser uses a supplied service until
        you add project files. Results below cover each exercise across your account. They refresh
        when you close a lab.
      </p>
      {failure && (
        <p role="alert">
          Could not refresh lab results. <button onClick={refresh}>Retry</button>
        </p>
      )}
      {rows.map((x) => (
        <div key={x.key}>
          <strong>
            {x.key} ·{" "}
            {x.independent ? "Independent pass" : x.passed ? "Assisted pass" : "No verified pass"}
            {x.failed ? " · recent failure" : ""}
            {x.changed && " · independent change passed"}
            {x.retained
              ? " · delayed pass"
              : x.due
                ? " · revision " + new Date(x.due).toLocaleDateString()
                : ""}
          </strong>
          {x.key === c.sql ? (
            <SqlLaunch only={x.key} onReturn={refresh} />
          ) : (
            <Coding only={x.key} onReturn={refresh} />
          )}
        </div>
      ))}
      <a href="#practice">Practice and delayed revision</a> ·{" "}
      <a href="#knowledge/frontend:api-recovery">Knowledge map</a>
    </details>
  );
}
function Write({ v, c, save }: { v: View; c: Brief; save: Save }) {
  const r = v.engagements?.[c.id],
    n = r?.notes.length ?? 0;
  const [minutes, time] = useState(0),
    [guided, guide] = useState(c.id !== "dispatch"),
    [tick, clock] = useState(Date.now());
  const [answer, edit, clear] = useDraft("field/" + c.id + "/" + n, r?.draft ?? "");
  const [choice, choose, clearChoice] = useDraft("field-choice/" + c.id + "/" + n, r?.choice ?? -1);
  const choosing = n === 3 && !!c.decision;
  const submission = choosing && choice >= 0 ? { answer, choice } : { answer };
  const left = r?.end
    ? Math.ceil((Date.parse(r.end) - v.serverNow - tick + v.receivedAt) / 1000)
    : Infinity;
  useEffect(() => {
    if (!r?.end) return;
    const handle = setInterval(() => clock(Date.now()), 1000);
    return () => clearInterval(handle);
  }, [r?.end]);
  function send(task: string, data: Record<string, unknown> = {}) {
    return save(
      "studio",
      {
        op: "engage",
        edition: 1,
        client: c.id,
        step: n,
        task,
        ...data,
        ...(task === "commit" && n === 7 && c.id === "dispatch"
          ? { release: c.stack[1].version }
          : {}),
      },
      v.revision,
    );
  }
  if (!r)
    return (
      <div className="ps-editor">
        <label>
          Support
          <select
            disabled={c.id === "dispatch"}
            value={guided ? "yes" : "no"}
            onChange={(e) => guide(e.target.value === "yes")}
          >
            <option value="yes">Guided</option>
            <option value="no">Independent</option>
          </select>
        </label>
        <label>
          Session
          <select value={minutes} onChange={(e) => time(+e.target.value)}>
            {[
              "Multi-session · untimed",
              "15 min · discovery",
              "30 min · scope",
              "60 min · integration",
              "90 min · prototype",
              "120 min · delivery",
            ].map((x, i) => (
              <option key={x} value={[0, 15, 30, 60, 90, 120][i]}>
                {x}
              </option>
            ))}
          </select>
        </label>
        {minutes > 0 && (
          <p>The clock continues between visits. Continue untimed after the deadline.</p>
        )}
        <button className="ps-main" onClick={() => send("start", { minutes, guided })}>
          Meet the customer
        </button>
      </div>
    );
  if (n === 9)
    return (
      <p>
        Transfer response saved for self-review. Compare it with your original incident and defend
        the new failure boundary.
      </p>
    );
  if (n === 8 && !c.transfer)
    return (
      <p>Independent transfer opens {new Date(r.due!).toLocaleString()}. Return then and reload.</p>
    );
  return (
    <div className="ps-editor">
      <small>
        {r.guided && n < 8 ? "Guided" : "Independent"} ·{" "}
        {r.expired
          ? "Untimed extension"
          : r.end
            ? left > 0
              ? Math.floor(left / 60) + "m " + (left % 60) + "s left"
              : "Time reached"
            : "Untimed"}
      </small>
      {left <= 0 && (
        <p>
          <button onClick={() => send("extend")}>Continue untimed</button>
        </p>
      )}
      {n === 0 && (
        <>
          <p>
            {r.asked.length} of {c.questions.length} areas explored
          </p>
          {c.replies.map((x, i) => (
            <div key={x}>
              <strong>{c.questions[r.asked[i]]}</strong>
              <pre>{x}</pre>
            </div>
          ))}
          <div className="ps-links">
            {c.questions.map((q, i) =>
              r.asked.includes(i) ? null : (
                <button disabled={left <= 0} key={q} onClick={() => send("ask", { probe: i })}>
                  {q}
                </button>
              ),
            )}
          </div>
        </>
      )}
      {n === 0 && c.objection && <p>{c.objection}</p>}
      {choosing && (
        <fieldset>
          <legend>{c.decision!.prompt}</legend>
          {c.decision!.options.map((x, i) => (
            <label key={x}>
              <input
                name="mapping"
                type="radio"
                checked={choice === i}
                onChange={() => choose(i)}
              />{" "}
              {x}
            </label>
          ))}
        </fieldset>
      )}
      {n === 4 && c.decision && (
        <p>
          Simulated result · {c.decision.outcome} {c.decision.follow}
        </p>
      )}
      {n === 4 && <pre>{c.trace}</pre>}
      {n === 5 && (
        <p>
          <strong>New request</strong> · {c.change}
        </p>
      )}
      {n === 8 && <p>{c.transfer}</p>}
      {r.guided && n < 8 && (
        <details>
          <summary>Coaching prompt</summary>
          {steps[n][2]}
        </details>
      )}
      <label>
        {steps[n][1]}
        <textarea rows={6} maxLength={3000} value={answer} onChange={(e) => edit(e.target.value)} />
      </label>
      <small>
        {answer === r.draft && (!choosing || choice === (r.choice ?? -1))
          ? "Draft synced"
          : answer
            ? "Local edit · sync before switching devices"
            : "20 characters minimum"}{" "}
        · Written self-review
      </small>
      {r.draft && answer !== r.draft && (
        <details>
          <summary>Compare synced draft</summary>
          <pre>{r.draft}</pre>
        </details>
      )}
      <div className="ps-links">
        <button
          className="ps-main"
          disabled={
            left <= 0 ||
            (c.id === "dispatch" &&
              n >= 3 &&
              n < 8 &&
              (!c.stack[n >= 5 ? 1 : 0].current || (n === 7 && c.stack[1].handover !== 8))) ||
            (choosing && choice < 0) ||
            answer.trim().length < 20 ||
            (!n && r.asked.length < 2)
          }
          onClick={async () => {
            if (await send("commit", submission)) {
              clear();
              clearChoice();
            }
          }}
        >
          {
            [
              "Send recap",
              "Submit proposal",
              "Save design",
              "Submit build",
              "File incident report",
              "Submit revision",
              "Save demonstration",
              "Hand over project",
              "Submit transfer",
            ][n]
          }
        </button>
        <button
          disabled={
            left <= 0 ||
            !answer.trim() ||
            (answer === r.draft && (!choosing || choice === (r.choice ?? -1)))
          }
          onClick={async () => {
            if (await send("draft", submission)) {
              clear();
              clearChoice();
            }
          }}
        >
          Sync draft
        </button>
      </div>
    </div>
  );
}
export default function Fieldwork({ v, save, client }: Props) {
  const [fresh, refresh] = useState<{ revision: number; record: Brief }>();
  const c =
      fresh?.revision === v.revision && fresh.record.id === client
        ? fresh.record
        : v.field.find((x) => x.id === client),
    r = v.engagements?.[client],
    n = r?.notes.length ?? 0;
  return (
    <div className="fieldwork">
      <div className="ps-links">
        <a href="#career/projects">Project Studio</a>
        {c && <a href={root}>All engagements</a>}
      </div>
      {!c ? (
        <Library v={v} />
      ) : (
        <>
          <small>
            {c.id === "dispatch"
              ? "Independent assessment"
              : c.labs
                ? "Runnable labs + customer practice"
                : "Guided investigation · synthetic data"}{" "}
            · {c.title}
          </small>
          <h2 aria-live="polite">
            {n < 8
              ? n + 1 + " of 8 · " + steps[n][0]
              : n === 8
                ? "Delayed transfer"
                : "Review complete"}
          </h2>
          <p>{c.brief}</p>
          {!!r?.minutes && !r.end && (
            <small>
              {r.minutes} min session ·{" "}
              {r.expired ? "continued after deadline" : "timed portion submitted"}
            </small>
          )}
          <details>
            <summary>Delivery plan · {Math.max(8 - n, 0)} milestones left</summary>
            {steps.map(([x], i) => (
              <p key={x}>
                {i < n ? "Submitted" : i === n ? "Current" : "Upcoming"} · {x}
              </p>
            ))}
          </details>
          {c.facts && (
            <details open={n === 1}>
              <summary>Customer record · {r!.asked.length} of 6 areas asked</summary>
              {c.facts.map(([q, a], i) => (
                <div key={q}>
                  <strong>
                    {q} · {r!.asked.includes(i) ? "Asked" : "Missed"}
                  </strong>
                  <pre>{a}</pre>
                </div>
              ))}
            </details>
          )}
          {r && n > 0 && (
            <details>
              <summary>Decisions and feedback</summary>
              <p>{c.objection}</p>
              {c.decision?.selected && (
                <p>
                  {c.decision.selected} · {c.decision.outcome} {c.decision.comparison}
                </p>
              )}
              {r.notes.map((a, i) => (
                <div key={i}>
                  <h3>{steps[i][0]}</h3>
                  <pre>{a}</pre>
                  <p>Self-check · {rubric[i]}</p>
                </div>
              ))}
              {n >= 5 && <pre>{c.trace}</pre>}
              {c.change && <p>{c.change}</p>}
              {c.comparison && <p>Compare your repair · {c.comparison}</p>}
              <p>
                Example recap · “We agreed to pilot one team on Friday. Could you confirm who signs
                off on exceptions?”
              </p>
              {n >= 6 && (
                <p>
                  Example update · “We paused imports at 10 am to protect the ledger. Finance is
                  checking affected rows. I’ll confirm the recovery count by noon.”
                </p>
              )}
            </details>
          )}
          {c.id === "dispatch" && n >= 3 && (
            <Desk
              key={v.revision}
              record={c}
              set={(record) => refresh({ revision: v.revision, record })}
            />
          )}
          {c.labs && n >= 3 && <Labs c={c} />}
          <Write key={n} v={v} c={c} save={save} />
          {n < 8 && r?.guided && <Lessons />}
          {n >= 4 && (
            <details>
              <summary>Related incident practice</summary>
              <p>
                Compare a second failure in the{" "}
                <a href={"#engineering/" + labFor[c.id]}>Engineering Lab</a>. In{" "}
                <a href="#career/projects/receipts">receipt milestone 12</a>, inspect a production
                incident and draft a runbook. Use Back to resume here.
              </p>
            </details>
          )}
          {n >= 5 && (
            <div className="ps-links">
              <a href="#career/interviews/decision/project:incident">Incident interview</a>
              <a href="#career/interviews/decision/project:tradeoff">Defend the design</a>
            </div>
          )}
          <p>
            Written decisions and discovery coverage do not establish mastery. Only verified
            submissions count toward lab evidence.
          </p>
        </>
      )}
    </div>
  );
}
