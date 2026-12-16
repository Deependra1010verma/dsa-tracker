import { LongHistory } from "./CareerStorage";
import { useState } from "react";
import {
  caption,
  centerKinds,
  changes,
  choices,
  closed,
  edition,
  artifacts,
  issue,
  labelsFor,
  title,
  weekly,
  workItems,
  type CenterKind,
} from "../../api/career/center";
import {
  fields as original,
  phases,
  type Item,
  type Values,
} from "../../api/career/contract";
import { subjects } from "../../api/tutor/contract";
import { projectRoute, labNames } from "../../api/career/studio";
import { concerns } from "../../api/career/papers";
import { draftSlot, readLocal, writeLocal, localKey } from "../../utils/drafts";
import { Select, type Save, type View } from "./shared";
import { Editor } from "./StudioEditor";
import "./projects.css";
import "./center.css";
const root = "#career/mission";
const pages = {
  goal: "Goals",
  company: "Companies",
  application: "Applications",
  referrals: "Referrals",
  feedback: "Interviews",
  achievement: "Achievements",
  review: "Weekly review",
};
type Props = { v: View; save: Save; practice: (id: string) => void };
const isKind = (s: string): s is CenterKind => centerKinds.some((k) => k === s);
const itemRoute = (id: string) => root + "/" + id;
const add = (kind: CenterKind, from = "") =>
  root + "/new/" + kind + (from ? "/" + from : "");
const linkFields: Record<string, string[]> = {
  Goal: ["goal", "profile"],
  Target: ["company"],
  Project: ["project"],
  Application: ["application"],
};
const noEdition = { Edition: "", Version: "", Claims: "", Approval: "" };
const projectReset = { ...noEdition, Artifact: "", "Artifact version": "" };
const grids: Record<CenterKind, [string, string[]][]> = {
  goal: [
    ["Direction", ["Name", "Role", "Focus skill", "Priority"]],
    [
      "Preferences",
      [
        "Domain",
        "Technology stack",
        "Target companies",
        "Target date",
        "Preparation time",
        "Notes",
      ],
    ],
  ],
  company: [
    ["Target", ["Company", "Role", "Goal", "Focus skill"]],
    [
      "Research and job description",
      [
        "Job URL",
        "Source type",
        "Source date",
        "Verification",
        "Requirements",
        "Process notes",
        "Research",
        "Project",
      ],
    ],
  ],
  application: [
    [
      "Opportunity",
      ["Target", "Company", "Role", "Status", "Goal", "Focus skill"],
    ],
    [
      "Job source and requirements",
      [
        "Job URL",
        "Source type",
        "Source date",
        "Verification",
        "Requirements",
        "Channel",
        "Applied date",
      ],
    ],
    [
      "Interview and dates",
      [
        "Format",
        "Interview stage",
        "Interview date",
        "Deadline date",
        "Follow-up date",
      ],
    ],
    [
      "Referral",
      [
        "Referral status",
        "Contact reference",
        "Request date",
        "Referral response",
        "Referral notes",
      ],
    ],
    ["Résumé and project", ["Project", "Edition"]],
    ["Outcome and notes", ["Outcome", "Outcome date", "Notes"]],
  ],
  feedback: [
    [
      "Interview round",
      ["Application", "Round", "Round date", "Focus skill", "Next objective"],
    ],
    [
      "Private reflection",
      [
        "Questions encountered",
        "Response quality",
        "Interviewer feedback",
        "My interpretation",
        "Technical difficulty",
        "Communication difficulty",
        "Unanswered questions",
      ],
    ],
  ],
  achievement: [
    [
      "Evidence",
      [
        "Name",
        "Type",
        "Recorded date",
        "Provenance",
        "Project",
        "Artifact",
        "Reference",
        "Description",
      ],
    ],
  ],
};
const descriptions = {
  goal: "Add a separate direction alongside your primary career goal. Time and role targets are aspirations.",
  company:
    "Keep research distinct from requirements. Checked by learner means you inspected the source on the recorded date.",
  application:
    "This private record never sends a request or application. Update dates and outcomes only from your own records.",
  feedback:
    "Record one actual round. Keep reported feedback separate from your interpretation. A focus is a practice choice, never an inferred reason for rejection.",
  achievement:
    "Describe your contribution. A reference alone cannot establish completion, external verification or a passing assessment.",
};
function evidenceReview(v: View, x: Values, update: (delta: Values) => void) {
  const ref = edition(v, x);
  const options =
    ref.p?.papers?.filter(
      (d) =>
        !d.removed &&
        ["resume", "portfolio"].includes(d.versions[0].value.kind),
    ) ?? [];
  if (!x.Project)
    return <p>Choose a project to review its résumé or portfolio.</p>;
  return (
    <>
      <Select
        name="Document edition"
        value={x.Edition || ""}
        options={{
          "": "No edition",
          ...Object.fromEntries(
            options.map((d) => [
              d.id,
              d.versions.at(-1)!.value.title + " · v" + d.versions.length,
            ]),
          ),
        }}
        onChange={(id) =>
          update({
            ...noEdition,
            Edition: id,
            Version:
              options.find((d) => d.id === id)?.versions.at(-1)?.id ?? "",
          })
        }
      />
      <a href={projectRoute(x.Project, "docs")}>Open private documentation</a>
      {ref.reason && (
        <p>
          {ref.reason}.{" "}
          {x.Edition && (
            <button onClick={() => update(noEdition)}>Detach edition</button>
          )}
        </p>
      )}
      {ref.version && ref.p && (
        <>
          <p>
            Include only reviewed sections for this role. Excluded sections and
            source contents stay outside the application. No document is
            submitted.
          </p>
          {ref.version.value.sections
            .filter((s) => s.body.trim())
            .map((s) => {
              const checked = ref.parts.includes(s);
              return (
                <div key={s.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        update({
                          Claims: (checked
                            ? ref.parts.filter((r) => r.id !== s.id)
                            : [...ref.parts, s]
                          )
                            .map((r) => r.id)
                            .join(","),
                          Approval: "",
                        })
                      }
                    />
                    Include {s.heading} · {s.basis}
                  </label>
                  {checked && (
                    <>
                      <pre>{s.body}</pre>
                      {concerns(ref.p!, s, ref.version!.value.kind).map(
                        (msg) => (
                          <p key={msg}>{msg}</p>
                        ),
                      )}
                    </>
                  )}
                </div>
              );
            })}
          <label>
            <input
              type="checkbox"
              checked={x.Approval === "Reviewed"}
              onChange={(e) =>
                update({ Approval: e.target.checked ? "Reviewed" : "" })
              }
            />
            I reviewed these claims for accuracy and confidentiality for this
            role.
          </label>
        </>
      )}
    </>
  );
}

function adoptTarget(target: Values) {
  const keys = [
    "Company",
    "Role",
    "Goal",
    "Job URL",
    "Requirements",
    "Focus skill",
    "Project",
    "Source type",
    "Source date",
    "Verification",
  ];
  return Object.fromEntries(
    keys.filter((k) => target[k]).map((k) => [k, target[k]]),
  );
}
function Entry({
  v,
  save,
  kind,
  item,
  from,
}: {
  v: View;
  save: Save;
  kind: CenterKind;
  item?: Item;
  from?: Item;
}) {
  const path = location.hash;
  const initial: Values =
    item?.values ??
    (kind === "application"
      ? {
          Status: "Interested",
          ...(from ? { ...adoptTarget(from.values), Target: from.id } : {}),
        }
      : kind === "feedback" && from
        ? { Application: from.id }
        : kind === "company" && from
          ? {
              Goal: from.id,
              Role: from.values.Role ?? "",
              "Focus skill": from.values["Focus skill"] ?? "",
            }
          : {});
  // Previous Mission builds used the signed-in career/edit slot. Offer a
  // comparison; importing an old draft must never overwrite a newer record.
  const [legacy] = useState(() => {
    if (kind !== "application" || from) return;
    const d = readLocal<{ key: string; values: Values }>(
      draftSlot("career/edit/" + (item?.id ?? kind)),
    );
    if (
      !d?.values ||
      (item ? item.id !== d.key : v.items.some((i) => i.id === d.key))
    )
      return;
    return Object.fromEntries(
      original.application.map((k) => [k, d.values[k] ?? ""]),
    );
  });
  const fields = labelsFor(kind);
  return (
    <div className="ps">
      <h2>
        {item ? "Edit" : "New"} {caption[kind].toLowerCase()}
      </h2>
      <p>{descriptions[kind]}</p>
      <Editor<Values>
        initial={initial}
        slot={"center/" + path}
        version={
          item
            ? (v.pagedHistory?.[item.id] ??
              v.centerHistory[item.id]?.at(-1)?.id)
            : undefined
        }
        existing={(key) =>
          !item && v.items.some((i) => i.id === key)
            ? itemRoute(key)
            : undefined
        }
        label={"Save " + caption[kind].toLowerCase()}
        validate={(x) =>
          issue(v, kind, x, item?.values) ||
          (item && !Object.keys(changes(initial, x)).length
            ? "This version is up to date."
            : "")
        }
        submit={async (x, key) => {
          const target = item?.id ?? key;
          const ok = await save(
            "center",
            {
              key: target,
              kind,
              archived: false,
              values: changes(item?.values ?? {}, x),
            },
            v.revision,
          );
          if (ok && location.hash === path)
            location.hash =
              !item && kind === "application" && !from
                ? root
                : itemRoute(target);
          return ok;
        }}
      >
        {(x, update) => {
          const change = (k: string, value: string) => {
            let extra: Values = {};
            if (k === "Target" && value) {
              const target = v.items.find((i) => i.id === value)!;
              const suggested = adoptTarget(target.values);
              if (
                Object.keys(suggested).some(
                  (a) => x[a] && x[a] !== suggested[a],
                ) &&
                !confirm(
                  "Use the selected company’s details in place of matching fields?",
                )
              )
                return;
              extra = { ...projectReset, ...suggested };
            }
            if (k === "Project") extra = projectReset;
            if (["Company", "Role"].includes(k) && x.Edition)
              extra = { Approval: "" };
            if (["Source type", "Source date", "Job URL"].includes(k))
              extra = { Verification: "Unchecked" };
            if (k === "Artifact")
              extra = {
                "Artifact version":
                  artifacts(v, x.Project)
                    .find((a) => a.id === value)
                    ?.versions.at(-1)?.id ?? "",
              };
            update(
              Object.fromEntries(
                Object.entries({ ...extra, [k]: value }).filter(([f]) =>
                  fields.includes(f),
                ),
              ),
            );
          };
          function field(k: string) {
            const value = x[k] ?? "";
            if (k === "Edition")
              return (
                <div key={k} className="cc-wide">
                  {evidenceReview(v, x, (patch) => update(patch))}
                </div>
              );
            let options: Record<string, string> | undefined;
            if (k === "Focus skill")
              options = Object.fromEntries(
                v.concepts.map((c) => [c.id, c.subject + " · " + c.name]),
              );
            if (k === "Priority") options = subjects;
            if (choices[k])
              options = Object.fromEntries(choices[k].map((s) => [s, s]));
            if (linkFields[k])
              options = Object.fromEntries(
                v.items
                  .filter((i) => !i.archived && linkFields[k].includes(i.kind))
                  .map((i) => [i.id, title(i)]),
              );
            if (k === "Artifact")
              options = Object.fromEntries(
                artifacts(v, x.Project).map((a) => [
                  a.id,
                  a.versions.at(-1)!.value.title + " · v" + a.versions.length,
                ]),
              );
            if (options)
              return (
                <Select
                  key={k}
                  name={k}
                  value={value}
                  options={{
                    "": "Choose if applicable",
                    ...options,
                    ...(value && !Object.hasOwn(options, value)
                      ? { [value]: "Unavailable reference" }
                      : {}),
                  }}
                  onChange={(s) => change(k, s)}
                />
              );
            const props = {
              "aria-label": k,
              value,
              onChange: (e: { target: { value: string } }) =>
                change(k, e.target.value),
              maxLength: 2400,
            };
            return (
              <label key={k}>
                {k}
                {/notes|feedback|difficulty|questions|interpretation|research|requirements|description|objective/i.test(
                  k,
                ) ? (
                  <textarea {...props} />
                ) : (
                  <input
                    type={
                      k.endsWith("date")
                        ? "date"
                        : k === "Job URL" || k === "Reference"
                          ? "url"
                          : "text"
                    }
                    {...props}
                  />
                )}
              </label>
            );
          }
          return (
            <>
              {legacy && (
                <details>
                  <summary>Compare previous Mission draft</summary>
                  <p>
                    The older local draft is still on this device. Compare it
                    with the open fields before importing.
                  </p>
                  <pre>{JSON.stringify(legacy, null, 2)}</pre>
                  <button
                    onClick={() =>
                      update({
                        ...legacy,
                        Approval: "",
                        Verification: "Unchecked",
                      })
                    }
                  >
                    Use previous application fields in this draft
                  </button>
                </details>
              )}
              {grids[kind].map(([name, keys], i) => {
                const group = <div className="cc-grid">{keys.map(field)}</div>;
                return i === 0 ? (
                  <div key={name}>{group}</div>
                ) : (
                  <details key={name}>
                    <summary>{name}</summary>
                    {group}
                    {name === "Referral" && (
                      <p>
                        Use a private contact alias. Set a reminder under
                        Interview and dates.
                      </p>
                    )}
                  </details>
                );
              })}
            </>
          );
        }}
      </Editor>
    </div>
  );
}

function Insight({ v, id }: { v: View; id: string }) {
  const c = v.concepts.find((c) => c.id === id);
  if (!c)
    return (
      <p>Choose a focus skill to compare this goal with recorded learning.</p>
    );
  return (
    <div className="cc-focus">
      <strong>{c.name}</strong> · {c.state}
      <p>
        {c.remediation
          ? c.remediation.reason
          : c.matched
            ? "An independent result supports this specific task. Explain a changed constraint."
            : c.assisted
              ? "Assisted practice is recorded. Try a short unaided check."
              : "Independent evidence is missing or old. Try a diagnostic before treating this as a gap."}
      </p>
      <div className="ps-links">
        {c.remediation && c.remediation.target !== c.id && (
          <a href={"#knowledge/" + c.remediation.target}>
            Check {v.concepts.find((x) => x.id === c.remediation?.target)?.name}
          </a>
        )}
        <a href={"#knowledge/" + c.id}>Inspect skill evidence</a>
        {c.lab && <a href={"#engineering/" + c.lab}>{c.lab in labNames ? labNames[c.lab as keyof typeof labNames] : "Investigation"} lab</a>}
        <a
          href={
            c.subject === "dsa"
              ? "#dsa/interview"
              : "#career/interviews/practice/" + c.id
          }
        >
          Rehearse a question
        </a>
        <a
          href="#career/planner"
          onClick={() =>
            writeLocal(localKey("career-planner-subject"), c.subject)
          }
        >
          Plan skill practice
        </a>
      </div>
    </div>
  );
}
function Week({ v, full = false }: { v: View; full?: boolean }) {
  const a = weekly(v.items, v.today);
  const live = v.items.filter((i) => !i.archived);
  const stages = live.filter((i) => i.kind === "milestone");
  const focus = live
    .filter(
      (i) =>
        i.values["Focus skill"] &&
        (i.kind !== "application" || !closed(i.values)) &&
        (i.kind !== "feedback" || a.rounds.includes(i)),
    )
    .map((i) => ({
      i,
      skill: v.concepts.find((c) => c.id === i.values["Focus skill"]),
    }))
    .sort(
      (a, b) =>
        Number(!!b.skill?.concern) - Number(!!a.skill?.concern) ||
        Number(b.i.kind === "feedback") - Number(a.i.kind === "feedback") ||
        b.i.updated.localeCompare(a.i.updated),
    )[0];
  const stale = a.apps.find(
    (i) => i.values.Edition && edition(v, i.values).reason,
  );
  const interview = a.dates.find((x) => x.field === "Interview date");
  const rows = full ? a.dates : a.dates.slice(0, 3);
  return (
    <section className="cc-week">
      <header>
        {full ? <h2>Weekly review</h2> : <h3>Weekly review</h3>}
        {!full && <a href={itemRoute("review")}>See all dates and outcomes</a>}
      </header>
      <p>
        {a.since} to {v.today} · {a.weekRounds.length} recorded{" "}
        {a.weekRounds.length === 1 ? "round" : "rounds"}
        {!!stages.length && (
          <>
            {" "}
            ·{" "}
            {
              stages.filter((i) => i.values.State === "Learner-confirmed")
                .length
            }{" "}
            of {stages.length} active milestones confirmed overall
          </>
        )}
      </p>
      {live.some((i) => i.kind === "goal") && (
        <p>
          Active goals ·{" "}
          {live
            .filter((i) => i.kind === "goal")
            .map((i) => (
              <a key={i.id} href={itemRoute(i.id)}>
                {title(i)} · {i.values.Role}{" "}
              </a>
            ))}
        </p>
      )}
      {interview && (
        <p>
          Next interview ·{" "}
          <a href={itemRoute(interview.i.id)}>{title(interview.i)}</a> ·{" "}
          {interview.date} · <a href="#tutor">Open Study Tutor</a>
        </p>
      )}
      {!rows.length && (
        <p>
          No outstanding dates. Add a follow-up or choose one skill to practice.
        </p>
      )}
      {rows.map(({ i, date, field }) => (
        <div className="cc-event" key={i.id + field}>
          <time dateTime={date}>
            {date < v.today ? "Overdue · " : ""}
            {date}
          </time>
          <a href={itemRoute(i.id)}>{title(i)}</a>
          <span>{field}</span>
        </div>
      ))}
      {stale && (
        <p>
          Review changed evidence for{" "}
          <a href={itemRoute(stale.id)}>{title(stale)}</a>
        </p>
      )}
      {focus?.skill && (
        <>
          <h3>Practice next · {title(focus.i)}</h3>
          {focus.i.kind === "feedback" && (
            <p>
              From your recorded round.{" "}
              <a href={itemRoute(focus.i.id)}>Review the reflection</a>
            </p>
          )}
          <Insight v={v} id={focus.skill.id} />
        </>
      )}
      {full && (
        <>
          <h3>Applications by current status</h3>
          <p>
            {a.apps.length} active records including final outcomes ·{" "}
            {a.apps.filter((i) => !closed(i.values)).length} unresolved ·{" "}
            {a.rounds.length} interview{" "}
            {a.rounds.length === 1 ? "round" : "rounds"} on file
          </p>
          {a.counts.length ? (
            <div className="cc-counts">
              {a.counts.map((x) => (
                <div key={x.name}>
                  <strong>{x.n}</strong>
                  {x.name}
                </div>
              ))}
            </div>
          ) : (
            <p>
              No applications yet. There is no outcome history to summarize.
            </p>
          )}
          <p>
            Counts include each non-archived application once. Rounds use their
            recorded dates. Clear a follow-up date when handled. Terminal
            statuses stop reminders.
          </p>
          {a.apps
            .filter((i) => closed(i.values))
            .map((i) => (
              <p key={i.id}>
                <a href={itemRoute(i.id)}>{title(i)}</a> · {i.values.Status}{" "}
                {i.values["Outcome date"]}
              </p>
            ))}
          <a href="#career/planner">Review confirmed study windows</a>
        </>
      )}
    </section>
  );
}
const hiddenIds = [
  "Edition",
  "Version",
  "Claims",
  "Artifact",
  "Artifact version",
];
function recordValue(v: View, k: string, value: string) {
  if (!value) return "Cleared";
  if (linkFields[k])
    return v.items.find((i) => i.id === value)
      ? title(v.items.find((i) => i.id === value)!)
      : "Unavailable";
  if (k === "Focus skill")
    return v.concepts.find((c) => c.id === value)?.name ?? value;
  return value;
}
function historyRows(v: View, rows: View["centerHistory"][string]) {
  return rows.map((h) => (
    <div key={h.id} className="cc-history">
      <small>
        {new Date(h.at).toLocaleString()} ·{" "}
        {h.archived ? "Archived" : "Recorded"}
      </small>
      {Object.entries(h.values).map(([key, value]) => (
        <p key={key}>
          {key} · {recordValue(v, key, value)}
        </p>
      ))}
    </div>
  ));
}
function RecordView({ item, v, save, practice }: { item: Item } & Props) {
  const x = item.values,
    k = item.kind as CenterKind,
    ref = edition(v, x);
  const related = v.items.filter(
    (i) =>
      !i.archived &&
      [i.values.Target, i.values.Application, i.values.Goal].includes(item.id),
  );
  const project = v.items.find((i) => i.id === x.Project && !i.archived);
  const a = artifacts(v, x.Project).find((a) => a.id === x.Artifact);
  return (
    <section className="career-lead">
      <small>
        {caption[k]} ·{" "}
        {item.archived ? "Archived" : x.Status || "Private record"}
      </small>
      <h2>{title(item)}</h2>
      <div className="ps-links">
        {!item.archived && (
          <>
            <a className="ps-main" href={itemRoute(item.id) + "/edit"}>
              Edit {caption[k].toLowerCase()}
            </a>
            {k === "goal" && (
              <a href={add("company", item.id)}>Add target for goal</a>
            )}
            {k === "company" && (
              <a href={add("application", item.id)}>Start application record</a>
            )}
            {k === "application" && (
              <a href={add("feedback", item.id)}>Record interview round</a>
            )}
          </>
        )}
        <button
          onClick={() =>
            void save("center", {
              kind: k,
              key: item.id,
              values: {},
              archived: !item.archived,
            })
          }
        >
          {item.archived ? "Restore record" : "Archive record"}
        </button>
      </div>
      {x["Focus skill"] && <Insight v={v} id={x["Focus skill"]} />}
      {k === "feedback" && (
        <p>
          Private learner account. Feedback and self-assessment remain separate
          from scored practice.
        </p>
      )}
      {workItems(v.items)
        .filter((w) => w.item.id === item.id)
        .map((w) => (
          <p key={w.key}>
            <a href={"#career/planner?task=" + encodeURIComponent(w.key)}>
              Plan · {w.title}
            </a>{" "}
            · {w.objective}
          </p>
        ))}
      {k === "application" && (
        <p>
          {x["Interview date"] && "Interview · " + x["Interview date"] + " · "}
          {x["Follow-up date"] && "Follow-up · " + x["Follow-up date"] + " · "}
          <a href="#tutor">Prepare in Tutor</a>
        </p>
      )}
      {project && (
        <div className="ps-links">
          <a href={projectRoute(project.id)}>{title(project)}</a>
          <a href={projectRoute(project.id, "docs")}>Project documentation</a>
          <button onClick={() => practice(project.id)}>
            Practice this project
          </button>
        </div>
      )}
      {x.Artifact && (
        <p>
          Supporting artifact ·{" "}
          {a?.versions.find((t) => t.id === x["Artifact version"])?.value
            .title ?? "Unavailable"}
          {a?.versions.at(-1)?.id !== x["Artifact version"] &&
            " · Evidence changed or withdrawn"}
        </p>
      )}
      {ref.version && (
        <details>
          <summary>
            Reviewed claims · {ref.version.value.title} · v
            {ref.d!.versions.indexOf(ref.version) + 1}
          </summary>
          {ref.reason && <p role="alert">{ref.reason}. Review before reuse.</p>}
          {ref.parts.map((s) => (
            <div key={s.id}>
              <strong>
                {s.heading} · {s.basis}
              </strong>
              <pre>{s.body}</pre>
            </div>
          ))}
          <p>
            Private association only. For local export review the edition
            separately in Portfolio.
          </p>
        </details>
      )}
      {ref.reason && <p>{ref.reason}</p>}
      <details>
        <summary>Private record details</summary>
        <dl>
          {Object.entries(x)
            .filter(([key, value]) => value && !hiddenIds.includes(key))
            .map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{recordValue(v, key, value)}</dd>
              </div>
            ))}
        </dl>
      </details>
      {v.pagedHistory?.[item.id] ? (
        <LongHistory key={v.revision} id={item.id} revision={v.revision}>
          {(rows) => historyRows(v, rows)}
        </LongHistory>
      ) : (
        <details>
          <summary>Chronological history · {item.history.length}</summary>
          {historyRows(v, v.centerHistory[item.id] ?? [])}
        </details>
      )}
      {related.length > 0 && (
        <>
          <h3>Linked records</h3>
          {related.map((i) => (
            <p key={i.id}>
              <a href={itemRoute(i.id)}>{title(i)}</a> ·{" "}
              {i.values.Status || i.values["Round date"] || i.kind}
            </p>
          ))}
        </>
      )}
    </section>
  );
}
export function CareerCenter({ path, ...props }: Props & { path: string }) {
  const { v } = props;
  const [, , tab, mode, parent] = path.split("/");
  const item = v.items.find((i) => i.id === tab && isKind(i.kind));
  const [filter, setFilter] = useState("Active");
  const kind = isKind(tab)
    ? tab
    : tab === "referrals"
      ? "application"
      : undefined;
  const records = v.items.filter(
    (i) =>
      i.kind === kind &&
      i.archived === (filter === "Archived") &&
      (tab !== "referrals" ||
        i.values["Referral status"] ||
        i.values["Contact reference"]) &&
      (["Active", "Archived"].includes(filter) || filter === i.values.Status),
  );
  return (
    <div className="cc">
      <nav aria-label="Career Center">
        <a href={root} aria-current={!tab ? "page" : undefined}>
          Overview
        </a>
        {Object.entries(pages).map(([key, name]) => (
          <a
            href={itemRoute(key)}
            aria-current={tab === key ? "page" : undefined}
            key={key}
          >
            {name}
          </a>
        ))}
        <a href="#career/projects">Résumé & portfolio</a>
      </nav>
      {!tab ? (
        <Week v={v} />
      ) : (
        <div className="ps">
          <small>Career Center · Private workspace</small>
          {tab === "review" ? (
            <Week v={v} full />
          ) : tab === "new" && isKind(mode) ? (
            <Entry
              {...props}
              kind={mode}
              from={v.items.find((i) => i.id === parent && !i.archived)}
            />
          ) : item ? (
            mode === "edit" && !item.archived && isKind(item.kind) ? (
              <Entry {...props} kind={item.kind} item={item} />
            ) : (
              <RecordView {...props} item={item} />
            )
          ) : kind ? (
            <>
              <h2>{pages[tab as keyof typeof pages]}</h2>
              {tab === "referrals" && (
                <p>
                  Open an application to update a referral or clear a follow-up
                  reminder. No messages are sent.
                </p>
              )}
              {kind === "goal" && (
                <p>
                  Manage your primary profile and intermediate milestones on the{" "}
                  <a href={root}>overview</a>. Add another direction here.
                </p>
              )}
              <div className="ps-links">
                <a className="ps-main" href={add(kind)}>
                  New {caption[kind].toLowerCase()}
                </a>
                {tab === "referrals" && (
                  <a href={itemRoute("application")}>
                    Choose existing application
                  </a>
                )}
                <Select
                  name="Show"
                  value={filter}
                  onChange={setFilter}
                  options={[
                    "Active",
                    "Archived",
                    ...(kind === "application" ? phases : []),
                  ]}
                />
              </div>
              {!records.length && (
                <p>
                  No matching records yet. All dates, research and outcomes come
                  from your own records.
                </p>
              )}
              {records.map((i) => (
                <div className="cc-event" key={i.id}>
                  <a href={itemRoute(i.id)}>{title(i)}</a>
                  <span>
                    {tab === "referrals"
                      ? i.values["Referral status"]
                      : i.values.Status ||
                        i.values.Provenance ||
                        i.values["Source type"] ||
                        i.values.Role}
                  </span>
                  <span>
                    {i.values["Follow-up date"] ||
                      i.values["Round date"] ||
                      i.values["Target date"]}
                  </span>
                </div>
              ))}
            </>
          ) : (
            <p>
              Record unavailable. Return to the overview or check archived
              records.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
