import { splitView } from "../../utils/splitView";
import { Suspense } from "react";
const Fieldwork=splitView(()=>import("./Fieldwork"));
import {SqlLaunch} from "../postgres/Launch";
import {Coding} from "../code/Launch";
import { useState, useEffect } from "react";
import { Editor, Field, Skills, type Update } from "./StudioEditor";
import {
  newDocument,
  newProfile,
  newSpec,
  nextStage,
  nextStep,
  projectRoute,
  emptyStudio,
  kinds,
  labNames,
  transitions,
  resolveLink,
  type Spec,
  type Profile,
  type Studio,
  type Milestone,
  type Artifact,
  type DocumentValue,
  type Status,
} from "../../api/career/studio";
import {receiptProfile,receiptStages,receiptRoadmap,receiptIndex,incidentPractice,investigations} from "../../api/career/receiptBlueprint";
import { lendingProfile, lendingStages } from "../../api/career/blueprint";
import { Portfolio } from "./Portfolio";
import type { View, Save } from "./shared";
import "./projects.css";

const root = "#career/projects";
const stamp = (s: string) => new Date(s).toLocaleString();
const uid = () => crypto.randomUUID();
type Props = { v: View; save: Save; practice: (id: string) => void };
function ProfileFields({ x, update }: { x: Profile; update: Update<Profile> }) {
  return (
    <>
      <Field
        label="Project name"
        short
        max={120}
        value={x.name}
        set={(name) => update({ name })}
      />
      <Field
        label="Objective"
        value={x.objective}
        set={(objective) => update({ objective })}
        tip="What should a user be able to demonstrate?"
      />
      <details>
        <summary>Scope, users and technology</summary>
        <Field
          label="Problem statement"
          value={x.problem}
          set={(problem) => update({ problem })}
        />
        <Field
          label="Intended users"
          short
          value={x.users}
          set={(users) => update({ users })}
        />
        <Field
          label="Technology stack"
          short
          value={x.stack}
          set={(stack) => update({ stack })}
        />
        <Field
          label="Difficulty"
          short
          value={x.difficulty}
          set={(difficulty) => update({ difficulty })}
        />
        <Field
          label="Estimated effort"
          short
          value={x.effort}
          set={(effort) => update({ effort })}
        />
        <Field
          label="Requirements"
          value={x.requirements}
          set={(requirements) => update({ requirements })}
          tip={kinds.Requirements}
        />
        <Field
          label="Repository URL"
          short
          value={x.repo}
          set={(repo) => update({ repo })}
          tip="HTTPS without credentials or query parameters"
        />
        <Skills ids={x.skills} change={(skills) => update({ skills })} />
      </details>
    </>
  );
}

function StageFields({
  x,
  update,
  earlier,
}: {
  x: Spec;
  update: Update<Spec>;
  earlier: Milestone[];
}) {
  return (
    <>
      <Field
        short
        max={120}
        label="Milestone name"
        value={x.name}
        set={(name) => update({ name })}
      />
      <Field
        label="Milestone objective"
        value={x.objective}
        set={(objective) => update({ objective })}
      />
      <Field
        label="Acceptance criterion"
        value={x.criterion}
        set={(criterion) => update({ criterion })}
        tip={kinds["Acceptance criteria"]}
      />
      <details>
        <summary>Outcome, deliverable and verification</summary>
        <Field
          label="Expected learner outcome"
          value={x.outcome}
          set={(outcome) => update({ outcome })}
        />
        <Field
          label="Prerequisites"
          value={x.prerequisites}
          set={(prerequisites) => update({ prerequisites })}
        />
        <Field
          label="Deliverable"
          short
          value={x.deliverable}
          set={(deliverable) => update({ deliverable })}
        />
        <Field
          label="Verification strategy"
          value={x.verify}
          set={(verify) => update({ verify })}
        />
      </details>
      <h3>Implementation tasks</h3>
      {x.tasks.map((t, i) => (
        <div className="ps-task" key={t.id}>
          <input
            type="checkbox"
            aria-label={"Done · " + t.title}
            checked={t.done}
            onChange={() =>
              update({
                tasks: x.tasks.map((a) =>
                  a === t ? { ...a, done: !a.done } : a,
                ),
              })
            }
          />
          <input
            aria-label={"Task " + (i + 1)}
            value={t.title}
            maxLength={240}
            onChange={(e) =>
              update({
                tasks: x.tasks.map((a) =>
                  a === t ? { ...a, title: e.target.value } : a,
                ),
              })
            }
          />
          <button
            aria-label={"Remove task " + (i + 1)}
            onClick={() => update({ tasks: x.tasks.filter((a) => a !== t) })}
          >
            ×
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          update({ tasks: [...x.tasks, { id: uid(), title: "", done: false }] })
        }
      >
        Add task
      </button>
      <details>
        <summary>Dependencies, skills and investigations</summary>
        {earlier.map((m) => (
          <label key={m.id}>
            <input
              type="checkbox"
              checked={x.depends.includes(m.id)}
              onChange={(e) =>
                update({
                  depends: e.target.checked
                    ? [...x.depends, m.id]
                    : x.depends.filter((id) => id !== m.id),
                })
              }
            />
            Requires {m.spec.name}
          </label>
        ))}
        <Skills ids={x.skills} change={(skills) => update({ skills })} />
        <div className="ps-links">
          {(Object.keys(labNames) as Spec["labs"]).map((id) => (
            <label key={id}>
              <input
                type="checkbox"
                checked={x.labs.includes(id)}
                onChange={(e) =>
                  update({
                    labs: e.target.checked
                      ? [...x.labs, id]
                      : x.labs.filter((k) => k !== id),
                  })
                }
              />
              {labNames[id]}
            </label>
          ))}
        </div>
      </details>
      <Field
        label="Learner notes"
        value={x.notes}
        set={(notes) => update({ notes })}
      />
    </>
  );
}

function ShowDocument({ value: x }: { value: DocumentValue }) {
  return (
    <div className="ps-doc">
      <small>{x.kind} · Learner provided</small>
      <h3>{x.title}</h3>
      {x.body && <pre>{x.body}</pre>}
      {x.ref && (
        <p>
          External reference · {x.visibility} · unverified
          <br />
          {x.ref}
        </p>
      )}
    </div>
  );
}
const reportFields = [
  "Diagnosis", "Supporting evidence and competing explanation", "Proposed correction",
  "Trade-off", "Regression setup, expected and observed results", "Customer update"
];
const incidentTemplate = reportFields.map(title => "## " + title + "\n").join("\n");
function validateReport({body}: DocumentValue) {
  const sections = body.split(/^## /m);
  const missing = reportFields.find(title => !sections.some(section =>
    section.startsWith(title + "\n") && section.slice(title.length).trim()
  ));
  return missing ? "Keep each heading and complete the section “" + missing + "”." : "";
}
function DocumentEditor({
  incident,
  docs,
  doc,
  route,
  send,
}: {
  incident?:string;
  docs: Artifact[];
  doc?: Artifact;
  route: string;
  send: Send;
}) {
  const last = doc?.versions.at(-1);
  const number=investigations.findIndex(([name])=>name===incident);
  const review=incidentPractice[number];
  return (
    <Editor
      initial={last?.value ?? (incident ? {...newDocument(),kind:"Debugging record" as const,title:incident,
        body:incidentTemplate}:newDocument())}
      version={last?.id}
      slot={route + "/artifact/" + (doc?.id ?? incident ?? "new")}
      label="Save artifact version"
      validate={incident ? validateReport : undefined}
      existing={(key) =>
        !doc && docs.some((a) => a.id === key) ? route : undefined
      }
      submit={async (value, key) => {
        const ok = await send({
          op: "artifact",
          key: doc?.id ?? key,
          base: last?.id ?? "",
          value,
        });
        if (ok) location.hash = route;
        return ok;
      }}
    >
      {(x, update) => (
        <>
          <h2>{doc ? "Revise artifact" : "New artifact"}</h2>
          <label>
            Artifact type
            <select
              value={x.kind}
              onChange={(e) =>
                update({ kind: e.target.value as DocumentValue["kind"] })
              }
            >
              {Object.keys(kinds).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <Field
            short
            label="Artifact title"
            max={120}
            value={x.title}
            set={(title) => update({ title })}
          />
          {incident && review ? <>
            <p>{investigations[number][1]} Record your hypothesis under Diagnosis. Cite an observation and a competing explanation before inspecting the case.</p>
            {["Diagnosis","Supporting evidence and competing explanation"].every(title=>x.body.split(/^## /m).some(s=>s.startsWith(title+"\n")&&s.slice(title.length).trim()))&&
             <details><summary>Investigate and verify</summary>
             <p>{review[1]}</p><p>{review[4]}</p><p>Interview follow-up · {review[2]}</p>
             <Coding only={review[0]}/>
             <a href={"#learn/topic/"+investigations[number][2]+"/reference"}>Inspect related case</a>
             <p>Compare the repair with the original failure. Name a prevention check and a trade-off. Explain which results are still uncertain.</p>
             <p>Customer update example · {review[3]}</p></details>}
           </> : <div className="ps-prompt">
            <small>Writing prompts · adapt to your project</small>
            <pre>{kinds[x.kind]}</pre>
            <button
              onClick={() =>
                update({
                  body: [x.body, kinds[x.kind]].filter(Boolean).join("\n\n"),
                })
              }
              disabled={x.body.length + kinds[x.kind].length > 11998}
            >
              Insert prompts
            </button>
          </div>}
          <div className="ps-writing">
            <Field
              label="Artifact content"
              max={12000}
              value={x.body}
              set={(body) => update({ body })}
            />
          </div>
          <p>
            Plain text or Markdown source · {x.body.length} / 12,000. New
            versions preserve earlier text.
          </p>
          <Field
            short
            label="Evidence reference"
            value={x.ref}
            set={(ref) => update({ ref })}
            tip="HTTPS URL, commit ID or screenshot name"
          />
          <label>
            Reference visibility
            <select
              value={x.visibility}
              onChange={(e) =>
                update({
                  visibility: e.target.value as DocumentValue["visibility"],
                })
              }
            >
              <option>Private</option>
              <option>Public reference</option>
            </select>
          </label>
          <p>
            Only cite material you can share. Public means you report that the
            link is accessible. Nothing is published, fetched, executed or
            independently verified. Keep secrets out of every version.
          </p>
        </>
      )}
    </Editor>
  );
}
type Send = (data: Record<string, unknown>) => Promise<boolean>;
function Artifacts({
  p,
  m,
  route,
  send,
  locked,
}: {
  p: Studio;
  m: Milestone;
  route: string;
  send: Send;
  locked: boolean;
}) {
  const available = p.stages
    .filter((x) => x !== m && !x.removed)
    .flatMap((s) =>
      s.artifacts
        .filter((a) => !a.removed && !m.links.some((l) => l.artifact === a.id))
        .map((a) => ({ s, a, v: a.versions.at(-1)! })),
    );
  return (
    <section>
      <header>
        <h2>Artifacts and decisions</h2>
        {!locked && <a href={route + "/new"}>Add artifact</a>}
      </header>
      {!m.artifacts.length && !m.links.length && (
        <p>
          Keep a decision, a failed test or a link to an external implementation
          here. Artifacts alone never complete a milestone.
        </p>
      )}
      {m.artifacts.map((a) => {
        const last = a.versions.at(-1)!;
        return (
          <details key={a.id}>
            <summary>
              {last.value.title} · {last.value.kind} · v{a.versions.length}
              {a.removed ? " · Withdrawn" : ""}
            </summary>
            <ShowDocument value={last.value} />
            <p>{stamp(last.at)}</p>
            {!locked && !a.removed && (
              <div className="ps-links">
                <a href={route + "/" + a.id}>Edit artifact</a>
                <button
                  onClick={() =>
                    void send({ op: "withdraw", key: a.id, base: last.id })
                  }
                >
                  Withdraw and retain history
                </button>
              </div>
            )}
            {a.versions
              .slice(0, -1)
              .reverse()
              .map((v, i) => (
                <details key={v.id}>
                  <summary>
                    Version {a.versions.length - 1 - i} · {stamp(v.at)}
                  </summary>
                  <ShowDocument value={v.value} />
                </details>
              ))}
          </details>
        );
      })}
      {m.links.map((link) => {
        const { version, state } = resolveLink(p, link);
        return (
          <details key={link.artifact}>
            <summary>
              Linked · {version?.value.title} · {state}
            </summary>
            <p>
              Pinned at {version && stamp(version.at)} ·{" "}
              {state === "Current"
                ? "Source unchanged"
                : "Check the source before relying on this copy."}
            </p>
            {version && <ShowDocument value={version.value} />}
            {!locked && (
              <button onClick={() => void send({ op: "unlink", link })}>
                Unlink this version
              </button>
            )}
          </details>
        );
      })}
      {!locked && available.length > 0 && (
        <details>
          <summary>Reuse another milestone’s artifact</summary>
          {available.map(({ s, a, v }) => (
            <p key={a.id}>
              <button
                onClick={() =>
                  void send({
                    op: "link",
                    link: { stage: s.id, artifact: a.id, version: v.id },
                  })
                }
              >
                Link {v.value.title} · v{a.versions.length}
              </button>{" "}
              from {s.spec.name}
            </p>
          ))}
        </details>
      )}
    </section>
  );
}
function Stage({
  p,
  m,
  route,
  send,
  tab,
}: {
  p: Studio;
  m: Milestone;
  route: string;
  send: Send;
  tab: string;
}) {
  const index=receiptIndex(m);
  const milestone=receiptRoadmap[index];
  const incident=index===11?investigations.find((_,i)=>tab==="incident-"+i):undefined;
  const following=p.stages.slice(p.stages.indexOf(m)+1).find(s=>!s.removed);
  const x = m.spec,
    locked = ["Learner completed", "Self-review"].includes(m.status);
  const earlier = p.stages
    .slice(0, p.stages.indexOf(m))
    .filter((s) => !s.removed);
  const doc = m.artifacts.find((a) => a.id === tab && !a.removed);
  const initial = { status: transitions(m.status)[0], note: "" };
  if (tab)
    return (
      <>
        <a href={route}>Back to {x.name}</a>
        {locked ? (
          <p>Reopen the milestone before editing.</p>
        ) : tab === "edit" ? (
          <Editor
            initial={x}
            version={m.edits.at(-1)?.id}
            slot={route + "/edit"}
            label="Save milestone"
            submit={async (value) => {
              const ok = await send({ op: "edit", value });
              if (ok) location.hash = route;
              return ok;
            }}
          >
            {(value, update) => (
              <StageFields x={value} update={update} earlier={earlier} />
            )}
          </Editor>
        ) : tab === "new" || incident || doc ? (
          <DocumentEditor
            incident={incident?.[0]}
            docs={m.artifacts}
            doc={doc}
            route={route}
            send={send}
          />
        ) : (
          <p>
            Artifact unavailable. Check withdrawn versions in the milestone
            history.
          </p>
        )}
      </>
    );
  return (
    <>
      <section className="career-lead">
        <small>{m.status} · Learner managed</small>
        <h2>{x.name}</h2>
        <a href={route.slice(0, route.lastIndexOf("/")) + "/docs"}>
          Documentation & portfolio
        </a>
        <p>{x.objective}</p>
        <h3>Acceptance criterion</h3>
        <p>{x.criterion}</p>
        {[
          ["Outcome", x.outcome],
          ["Deliverable", x.deliverable],
          ["Prerequisites", x.prerequisites],
          ["Verify", x.verify],
          ["Notes", x.notes],
        ].map(
          ([label, value]) =>
            value && (
              <p key={label}>
                <b>{label}</b> · {value}
              </p>
            ),
        )}
        {earlier
          .filter((s) => x.depends.includes(s.id))
          .map((s) => (
            <p key={s.id}>
              Requires {s.spec.name} · {s.status}
            </p>
          ))}
        <ul>
          {x.tasks.map((t) => (
            <li key={t.id}>
              {t.done ? "Done" : "Open"} · {t.title}
            </li>
          ))}
        </ul>
        {!locked && <a href={route + "/edit"}>Edit milestone and tasks</a>}
        <div className="ps-prompt">
          <small>Next five minutes</small>
          <p>{nextStep(m, p)}</p>
          <a
            href={
              "#career/planner?task=" +
              encodeURIComponent(route.replace("#career/projects/", "project/"))
            }
          >
            Plan project work
          </a>{" "}
          · <a href="#tutor">Study Tutor</a>
        </div>
        {milestone && <div className="ps-links">
          {index===12&&<details><summary>Build the receipt REST service</summary><p>Connect owner-scoped search, idempotent creation and versioned updates. Verify failure rollback in the service lab. Defend the transaction boundary and explain how a client retries after losing a response.</p><Coding only="web-transactions"/><Coding only="web-spring-interview"/><details><summary>Rehearse the production handoff</summary><p>Authorize receipt dispatch, test competing changes, then follow the event through publication and duplicate delivery. Each lab resets its fixtures. Explain how you would reconcile the committed order after a consumer restart.</p><Coding only="web-handoff"/><Coding only="web-edits"/><Coding only="web-events"/><Coding only="web-kafka"/></details><details><summary>Recover a checkout across services</summary><p>Start with a warm stock read. Predict what should survive a rejected payment, a lost publish acknowledgement and a notification retry. Inspect Redis, Kafka and committed rows together. Repair the checkout, then implement the safety stock change.</p><Coding only="web-checkout"/></details></details>}
          {index===12&&<details><summary>Persist receipts and reserve stock · Hibernate</summary><p>After SQL, implement the repository and service boundary. Race retries and check that only one dispatch commits. Then explain how an HTTP client can retry safely and what changes under inventory contention.</p><Coding only="orm-import"/><Coding only="orm-stock"/><Coding only="orm-reconcile"/></details>}
          {index===12&&<details><summary>Receipt and inventory persistence · PostgreSQL</summary><p>Check the tenant key, import and dispatch evidence before moving to the Hibernate mapping. Use the session lab to test a race for stock.</p>{["ledger","pg17-db-interview-1@1","pg17-db-interview-2@1","reserve","pg17-query-plan-1@1"].map(id=><SqlLaunch key={id} only={id}/>)}</details>}{index===12 && <details><summary>Test receipt and inventory decisions in Java</summary><p>Use an in-memory ledger. Identify the transaction and repository constraints needed for durable retries. Explain the customer impact of a double debit.</p><Coding only="desk-pay"/><Coding only="desk-kit"/></details>}
          {index===12 && <details><summary>Connect the React client</summary><p>Start with paged receipts, then handle a lost acknowledgement. Show how cancellation differs from rollback. In the inventory lab, resolve a version conflict and prove replay leaves one receipt.</p><a href="#learn/topic/frontend:api-recovery/overview">Review API recovery</a><Coding only="ui-ledger"/><Coding only="ui-receipts"/></details>}
          {index===12 && <a href="#learn/topic/devops:devops-interview/ops-devops-interview-write">Defend the delivery plan</a>}
          {index>=7 && <a href="#learn/topic/hld:multi-region/arch-multi-region-write">Evolve the architecture</a>}
          <a href={"#learn/topic/"+milestone[6]+"/"+milestone[7]+"/reference"}>Open related lesson or lab</a>
          {following && <a href={projectRoute(route.split("/")[2],following.id)}>Next · {following.spec.name}</a>}
        </div>}
        {index===11 && <details>
          <summary>Investigate {investigations.length} incidents</summary>
          <a href="#learn/topic/net:net-interview/simulate">Trace a request from DNS to the database →</a>
          <p>Write your own hypothesis before inspecting the related case. Cite evidence and specify the regression check.</p>
          {investigations.map(([name,prompt],i)=><details key={name}>
            <summary>{name}</summary><p>{prompt}</p>
            {!locked && <a href={route+"/incident-"+i}>Write incident report</a>}
          </details>)}
        </details>}
        <Skills ids={x.skills} />
        <div className="ps-links">
          {x.labs.map((id) => (
            <a key={id} href={"#engineering/" + id}>
              {labNames[id]}
            </a>
          ))}
        </div>
      </section>
      <Artifacts p={p} m={m} route={route} send={send} locked={locked} />
      <Editor
        key={m.status + m.history.length}
        slot={route + "/status/" + m.history.length}
        initial={initial}
        label="Record status"
        submit={async (value) => send({ op: "status", ...value })}
      >
        {(value, update) => (
          <>
            <h3>Review and status</h3>
            <p>
              Check the criterion against actual observations. Return to In
              progress to refuse or reopen a result. Completion is your
              declaration only.
            </p>
            <label>
              Next status
              <select
                value={value.status}
                onChange={(e) => update({ status: e.target.value as Status })}
              >
                {transitions(m.status).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <Field
              label="Reason or verification result"
              value={value.note}
              set={(note) => update({ note })}
              tip="What passed, failed or is blocked?"
            />
          </>
        )}
      </Editor>
      <section>
        <h3>Milestone history</h3>
        {m.history
          .slice()
          .reverse()
          .map((h, i) => (
            <details key={i}>
              <summary>
                {h.status} · {stamp(h.at)}
              </summary>
              <p>{h.note}</p>
              <p>
                Criterion ·{" "}
                {m.edits.find((e) => e.id === h.spec)?.value.criterion}
              </p>
              {h.links.map((l) => {
                const r = resolveLink(p, l);
                return (
                  <p key={l.artifact}>
                    {r.version?.value.title} · {r.state} ·{" "}
                    {r.version && stamp(r.version.at)}
                  </p>
                );
              })}
            </details>
          ))}
        {m.edits.map((v, i) => (
          <details key={v.id}>
            <summary>
              Definition {i + 1} · {stamp(v.at)}
            </summary>
            <pre>{JSON.stringify(v.value, null, 2)}</pre>
          </details>
        ))}
      </section>
    </>
  );
}
export function ProjectStudio(props: Props) {
  const [hash, set] = useState(location.hash);
  useEffect(() => {
    const listen = () => {
      set(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", listen);
    return () => window.removeEventListener("hashchange", listen);
  }, []);
  const usage = props.v.studioUsage;
  return (
    <div className="ps">
      {hash.split("/")[2]==="fde"?<Suspense fallback="Opening project…"><Fieldwork key={hash} v={props.v} save={props.save} client={hash.split("/")[3]}/></Suspense>:<ProjectPage {...props} key={hash} hash={hash} />}
      <details>
        <summary>Project history capacity</summary>
        <p>
          {usage.changes} of {usage.maxChanges} project saves ·{" "}
          {usage.bytes.toLocaleString()} of {usage.maxBytes.toLocaleString()}{" "}
          bytes. These count toward shared career storage (
          {props.v.capacity.bytes.toLocaleString()} of {props.v.capacity.maxBytes.toLocaleString()} bytes and{" "}
          {props.v.capacity.events} of {props.v.capacity.maxEvents} changes). Export v5 backups
          regularly.
        </p>
      </details>
    </div>
  );
}
function ProjectPage({ v, save, practice, hash }: Props & { hash: string }) {
  const [, , requested, stage, tab = ""] = hash.split("/");
  const items = v.items.filter((i) => i.kind === "project" && !i.archived);
  const existing=items.find(i=>v.studios?.[i.id]?.stages.some(m=>!m.removed && receiptIndex(m)>=0));
  const id=requested==="receipts" && existing?existing.id:requested;
  const item = items.find((i) => i.id === id);
  const p = v.studios?.[id] ?? emptyStudio();
  const next = nextStage(p);
  const [notice, say] = useState("");
  const send: Send = async (d) => {
    const ok = await save(
      "studio",
      {
        project: id,
        ...(stage && stage !== "scope" && stage !== "add" ? { stage } : {}),
        ...d,
      },
      v.revision,
    );
    if (ok) say("Saved to your workspace");
    return ok;
  };
  if (!id)
    return (
      <>
        <section className="career-lead">
          <small>Build in your own editor</small>
          <h2>Project Studio</h2>
          <p>
            Define a real problem, test one change and keep the evidence behind
            your decisions. Existing projects come from Mission control.
          </p>
          <div className="ps-links">
            <a href="#career/projects/fde">Customer engagements · FDE</a>
            <a className="ps-main" href={root+"/receipts"}>{existing?"Receipt service roadmap":"Explore the receipt capstone"}</a>
            <a href={root + "/new/custom"}>
              Start a custom project
            </a>
            <a href={root + "/new/lending"}>Explore the lending blueprint</a>
          </div>
        </section>
        <h2>Active projects</h2>
        {!items.length && (
          <p>Start with a name. Scope and milestones can grow as you learn.</p>
        )}
        <div className="ps-grid">
          {items.map((i) => {
            const studio = v.studios?.[i.id] ?? emptyStudio();
            const n = nextStage(studio);
            const count = studio.stages.filter((m) => !m.removed).length;
            return (
              <section key={i.id}>
                <small>
                  {i.values.Visibility} · {count} milestones
                </small>
                <h3>
                  <a href={projectRoute(i.id)}>{i.values.Name}</a>
                </h3>
                <p>{i.values.Objective}</p>
                {n ? (
                  <a href={projectRoute(i.id, n.id)}>Resume · {n.spec.name}</a>
                ) : (
                  <p>
                    {count
                      ? "All active milestones declared complete"
                      : "Define the first milestone"}
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </>
    );
  const back = (
    <div className="ps-links">
      <a href={root}>All projects</a>
      {item && stage && <a href={projectRoute(id)}>{item.values.Name}</a>}
    </div>
  );
  if(id==="receipts" && !item) return <>
    {back}
    <section className="career-lead">
      <small>Backend capstone · 13 milestones</small>
      <h2>Receipt service</h2>
      <p>{receiptProfile().problem}</p><a href="#learn/topic/hld:multi-region/arch-multi-region-write">Evolve the receipt architecture →</a>
      <p>Follow a Java command through PostgreSQL, Hibernate and Spring Boot to a recoverable delivery. Build locally and keep your evidence in this private project.</p>
      <button className="ps-main" onClick={async e=>{
        const button=e.currentTarget;
        button.disabled=true;
        const project=uid(),seeds=receiptStages();
        try{
          if(await save("studio",{op:"create",project,value:receiptProfile(),seeds},v.revision))
            location.hash=projectRoute(project);
        }finally{button.disabled=false;}
      }}>Start receipt project</button>
      <ol>{receiptRoadmap.map(([name,goal])=><li key={name}><details><summary>{name}</summary>{goal}</details></li>)}</ol>
      <a href="#career/interviews/external/lld:requirements">Try the independent inventory challenge</a>
    </section>
  </>;
  if (id === "new" || (stage === "scope" && item)) {
    const guided = id === "new" && stage === "lending";
    const initialProfile = item
      ? {
          ...(p.profiles.at(-1)?.value ?? newProfile()),
          name: item.values.Name,
          stack: item.values.Technologies ?? "",
          objective: item.values.Objective ?? "",
        }
      : guided
        ? lendingProfile()
        : newProfile();
    return (
      <>
        {back}
        <h2>
          {guided
            ? "Community lending desk · Example blueprint"
            : item
              ? "Project scope"
              : "Custom project"}
        </h2>
        {guided && (
          <>
            <p>
              Editable proposal for a local Java 21 project. Use an isolated Git
              repository, Spring Boot and disposable PostgreSQL. Start with two
              fictional readers. Build one rule and its failing test before
              expanding. No work is pre-completed.
            </p>
            <details>
              <summary>Preview five core and two optional milestones</summary>
              {lendingStages().map(({ spec }) => (
                <p key={spec.name}>
                  <b>{spec.name}</b> · {spec.criterion}
                </p>
              ))}
            </details>
          </>
        )}
        <Editor
          initial={initialProfile}
          slot={hash}
          label={item ? "Save scope" : "Create project"}
          existing={(key) =>
            !item && items.some((i) => i.id === key)
              ? projectRoute(key)
              : undefined
          }
          submit={async (value, key) => {
            const project = item?.id ?? key;
            const ok = await save(
              "studio",
              {
                op: item ? "configure" : "create",
                project,
                value,
                seeds: guided ? lendingStages() : [],
              },
              v.revision,
            );
            if (ok) location.hash = projectRoute(project);
            return ok;
          }}
        >
          {(x, update) => <ProfileFields x={x} update={update} />}
        </Editor>
      </>
    );
  }
  if (!item)
    return (
      <>
        {back}
        <p>
          Project unavailable. Restore archived projects in Mission control.
        </p>
      </>
    );
  if (stage === "docs")
    return (
      <>
        {back}
        <Portfolio
          project={id}
          p={p}
          visibility={item.values.Visibility}
          profile={{
            ...(p.profiles.at(-1)?.value ?? newProfile()),
            name: item.values.Name,
            objective: item.values.Objective ?? "",
            stack: item.values.Technologies ?? "",
          }}
          hash={hash}
          practice={practice}
          revision={v.revision}
          save={save}
        />
      </>
    );
  if (stage === "add")
    return (
      <>
        {back}
        <h2>New milestone</h2>
        <Editor
          initial={newSpec()}
          slot={hash}
          existing={(key) =>
            p.stages.some((m) => m.id === key)
              ? projectRoute(id, key)
              : undefined
          }
          label="Create milestone"
          submit={async (value, key) => {
            const ok = await send({ op: "add", stage: key, value });
            if (ok) location.hash = projectRoute(id, key);
            return ok;
          }}
        >
          {(x, update) => (
            <StageFields
              x={x}
              update={update}
              earlier={p.stages.filter((m) => !m.removed)}
            />
          )}
        </Editor>
      </>
    );
  const alert = notice && <p role="status">{notice}</p>;
  if (stage) {
    const m = p.stages.find((m) => m.id === stage && !m.removed);
    return (
      <>
        {back}
        {alert}
        {m ? (
          <Stage
            p={p}
            m={m}
            send={send}
            route={projectRoute(id, stage)}
            tab={tab}
          />
        ) : (
          <p>
            Milestone unavailable. Check retired milestones in this project.
          </p>
        )}
      </>
    );
  }
  const receipt=p.stages.some(m=>receiptIndex(m)>=0);
  const challenge=v.rounds.slice().reverse().find(r=>r.defense?.external && r.ids[0]==="lld:requirements" && !r.finished);
  const scope = p.profiles.at(-1)?.value;
  const active = p.stages.filter((m) => !m.removed);
  return (
    <>
      {back}
      {alert}
      <section className="career-lead">
        <small>
          {item.values.Visibility} ·{" "}
          {active.filter((m) => m.status === "Learner completed").length} of{" "}
          {active.length} learner completed
        </small>
        <h2>{item.values.Name}</h2>
        <p>{item.values.Objective}</p>
        {receipt && next && <div className="ps-prompt">
          <small>Current milestone · {next.status}</small>
          <h3>{next.spec.name}</h3>
          <p>{next.status==="Blocked"?next.history.at(-1)?.note:next.spec.tasks.find(t=>!t.done)?.title??nextStep(next,p)}</p>
          <a className="ps-main" href={projectRoute(id,next.id)}>Continue project</a>
        </div>}
        {receipt && <details>
          <summary>Independent challenge and project defense</summary>
          <p>Work without the guided solution. Reports and spoken answers remain self-reported. No learner code runs here.</p>
          <div className="ps-links">
            <a href={challenge?"#career/interviews/round/"+challenge.id+"/0":"#career/interviews/external/lld:requirements"}>{challenge?"Resume inventory challenge":"Inventory challenge"}</a>
            <a href={"#career/interviews/decision/project:tradeoff/"+id}>Defend the architecture</a>
            <a href={"#career/interviews/decision/project:ownership/"+id}>Brief the customer</a>
          </div>
        </details>}
        {!receipt && <p>{item.values.Technologies}</p>}
        {scope && !receipt && (
          <>
            <p>{scope.problem}</p>
            <p>
              {[scope.users, scope.difficulty, scope.effort]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p>{scope.requirements}</p>
            {scope.repo && <p>Unverified repository · {scope.repo}</p>}
            <Skills ids={scope.skills} />
          </>
        )}
        <div className="ps-links">
          <a className={receipt?undefined:"ps-main"} href={projectRoute(id, "docs")}>
            Documentation & portfolio
          </a>
          <a href={projectRoute(id, "scope")}>Edit scope</a>
          <button onClick={() => practice(id)}>
            Practice project deep dive
          </button>
        </div>
        {!receipt && next && (
          <div className="ps-prompt">
            <small>Suggested next milestone</small>
            <h3>
              <a href={projectRoute(id, next.id)}>{next.spec.name}</a>
            </h3>
            <p>{nextStep(next, p)}</p>
            {next.status === "Blocked" && (
              <p>Blocker · {next.history.at(-1)?.note}</p>
            )}
          </div>
        )}
      </section>
      <div className="ps-links">
        <h2>Milestones</h2>
        <a href={projectRoute(id, "add")}>Add milestone</a>
      </div>
      {!active.length && (
        <p>
          Define the smallest outcome a user can verify. Include an input, a
          failure and a result you can observe.
        </p>
      )}
      {active.map((m, i) => (
        <section key={m.id} className={receipt?"ps-roadmap-row":undefined}>
          <small>
            {i + 1} · {m.status} ·{" "}
            {m.artifacts.filter((a) => !a.removed).length} artifacts
          </small>
          <h3>
            <a href={projectRoute(id, m.id)}>{m.spec.name}</a>
          </h3>
          {(!receipt || next===m) && <p>{m.spec.criterion}</p>}
          {m.status === "Blocked" && <p>Blocked · {m.history.at(-1)?.note}</p>}
          <details>
            <summary>Order and lifecycle</summary>
            <div className="ps-links">
              {[-1, 1].map((delta) => (
                <button
                  key={delta}
                  disabled={!active[i + delta]}
                  onClick={() => void send({ op: "move", stage: m.id, delta })}
                >
                  {delta < 0 ? "Move earlier" : "Move later"}
                </button>
              ))}
              {m.status === "Planned" && (
                <button
                  onClick={() => void send({ op: "remove", stage: m.id })}
                >
                  Retire planned milestone
                </button>
              )}
            </div>
          </details>
        </section>
      ))}
      <details>
        <summary>Scope history and retired milestones</summary>
        {p.profiles.map((pr) => (
          <details key={pr.id}>
            <summary>
              {pr.value.name} · {stamp(pr.at)}
            </summary>
            <pre>{JSON.stringify(pr.value, null, 2)}</pre>
          </details>
        ))}
        {p.stages
          .filter((x) => x.removed)
          .map((m) => (
            <details key={m.id}>
              <summary>{m.spec.name} · Retired</summary>
              <pre>{JSON.stringify(m, null, 2)}</pre>
            </details>
          ))}
      </details>
    </>
  );
}
