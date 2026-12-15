import {CareerCenter} from "./CareerCenter";
import {caption,upcoming} from "../../api/career/center";
import { cases } from "../../theory/CasePreview";
import { conceptRoute } from "../../theory/curriculumRoutes";
import { localKey, writeLocal } from "../../utils/drafts";
import { useState,useEffect } from "react";
import {
  areas,
  fields,
  phases,
  roles,
  type Item,
  type Kind,
  type Values,
} from "../../api/career/contract";
import { subjects, type Card } from "../../api/tutor/contract";
import { Select, localTime, useDraft, type View, type Save } from "./shared";
const names = {
  ...caption,
  profile: "Career goal",

  project: "Project",
  milestone: "Milestone",
  skill: "Skill reflection",
  preset: "Interview preset",
};
const choices: Record<string, Record<string, string> | readonly string[]> = {
  Status: phases,
  Visibility: ["Private", "Confidential", "Portfolio"],
  State: ["Planned", "Learner-confirmed"],
  "Self-assessment": [
    "Not evaluated",
    "Needs practice",
    "Learner-confirmed proficiency",
  ],
  Subject: areas,
  Priority: subjects,
  "Role template": ["", ...Object.keys(roles)],
};
function Editor({
  kind,
  item,
  revision,
  save,
  close,
  today,
}: {
  today: string;
  kind: Kind;
  item?: Item;
  revision: number;
  save: Save;
  close: () => void;
}) {
  const [draft, set, clear] = useDraft("edit/" + (item?.id ?? kind), {
    key: item?.id ?? crypto.randomUUID(),
    expected: revision,
    values: {
      ...Object.fromEntries(fields[kind].map((k) => [k, ""])),
      Status: "Saved",
      Visibility: "Private",
      State: "Planned",
      Subject: "dsa",
      "Self-assessment": "Not evaluated",
      ...item?.values,
    } as Values,
  });
  const v = draft.values;
  const update = (k: string, x: string) =>
    set({ ...draft, values: { ...v, [k]: x } });
  return (
    <form
      className="career-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await save(
            "item",
            {
              key: draft.key,
              kind,
              archived: item?.archived ?? false,
              values: Object.fromEntries(
                fields[kind].map((k) => [k, v[k] ?? ""]),
              ),
            },
            draft.expected,
          )
        ) {
          clear();
          close();
        }
      }}
    >
      <h3>{names[kind]}</h3>
      {kind === "project" && (
        <p>
          Use a shareable description. Keep employer credentials and proprietary
          material out of your notes.
        </p>
      )}
      {kind === "profile" && (
        <p>
          Role templates are editable study guides. Company and compensation
          targets are private preferences. Priority applies when generating a
          planner proposal.
        </p>
      )}
      {fields[kind].map((k) =>
        k === "Requirements" ? (
          <fieldset key={k}>
            <legend>Target requirements</legend>
            {Object.entries(areas)
              .filter(([key]) => !["any", "theory"].includes(key))
              .map(([key, title]) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={v[k]?.split(",").includes(key) ?? false}
                    onChange={(e) =>
                      update(
                        k,
                        (e.target.checked
                          ? [...(v[k] || "").split(",").filter(Boolean), key]
                          : (v[k] || "").split(",").filter((x) => x !== key)
                        ).join(","),
                      )
                    }
                  />
                  {title}
                </label>
              ))}
            {v["Role template"] && (
              <button
                type="button"
                onClick={() => update(k, roles[v["Role template"]].join(","))}
              >
                Use template requirements
              </button>
            )}
          </fieldset>
        ) : choices[k] ? (
          <Select
            key={k}
            name={k}
            value={v[k] || Object.keys(choices[k])[0]}
            options={choices[k]}
            onChange={(x) => update(k, x)}
          />
        ) : (
          <label key={k}>
            {k}
            {[
              "Notes",
              "Architecture",
              "Contribution",
              "Challenge",
              "Decision",
              "Lessons",
              "Reported outcome",
              "Improvement area",
            ].includes(k) ? (
              <textarea
                maxLength={2400}
                value={v[k]}
                onChange={(e) => update(k, e.target.value)}
              />
            ) : (
              <input
                type={
                  k.toLowerCase().endsWith("date")
                    ? "date"
                    : k === "Job URL"
                      ? "url"
                      : "text"
                }
                maxLength={2400}
                value={v[k]}
                onChange={(e) => update(k, e.target.value)}
              />
            )}
          </label>
        ),
      )}
      {kind === "milestone" && (
        <label>
          Set horizon
          <select
            defaultValue=""
            onChange={(e) => {
              const d = new Date(today);
              d.setUTCDate(d.getUTCDate() + Number(e.target.value));
              update("Target date", d.toISOString().slice(0, 10));
            }}
          >
            <option value="">Custom date</option>
            {[7, 30, 90, 180].map((n) => (
              <option key={n} value={n}>
                {n} days
              </option>
            ))}
          </select>
        </label>
      )}
      {draft.expected !== revision && (
        <p role="alert">
          A newer workspace revision exists. Compare the confirmed record before
          applying your draft.{" "}
          <button
            type="button"
            onClick={() => set({ ...draft, expected: revision })}
          >
            Use current revision
          </button>
        </p>
      )}
      <button className="primary-btn">Save {names[kind].toLowerCase()}</button>
      <button
        type="button"
        onClick={() => {
          clear();
          close();
        }}
      >
        Discard draft
      </button>
    </form>
  );
}
export function Mission({
  v,
  save,
  practice,
  openActivity,
}: {
  openActivity: (card: Pick<Card, "destination">) => void;
  v: View;
  save: Save;
  practice: (id: string) => void;
}) {
  const [edit, setEdit] = useState<{ kind: Kind; id?: string }>();
  const [filter, setFilter] = useState("Active");
  const [path,route]=useState(location.hash);
  useEffect(()=>{ const listen=()=>{route(location.hash);window.scrollTo(0,0)};window.addEventListener("hashchange",listen);return ()=>window.removeEventListener("hashchange",listen)},[]);
  const center=<CareerCenter key={path} v={v} save={save} practice={practice} path={path}/>;
  if(path.startsWith("#career/mission/"))return center;
  const profile = v.items.find((i) => i.kind === "profile");
  const live = v.items.filter((i) => !i.archived);
  const otherGoal=live.find(i=>i.kind==="goal");
  const needed = (profile?.values.Requirements || "")
    .split(",")
    .filter(Boolean);
  const editKind = (kind: Kind) =>
    setEdit({ kind, id: kind === "profile" ? profile?.id : undefined });
  return (
    <>
      <section className="career-lead">
        <small>Career direction</small>
        <h2>
          {profile?.values["Target roles"] || otherGoal?.values.Role ||
            "Choose the role you want to prepare for"}
        </h2>
        <p>
          {profile?.values["Career direction"] || otherGoal?.values.Name ||
            "Set a private target and choose the skills you want to practice."}{" "}
          {profile?.values["Target date"]??otherGoal?.values["Target date"]}
        </p>
        <button className="primary-btn" onClick={() => editKind("profile")}>
          {profile ? "Edit career goal" : "Set career goal"}
        </button>{" "}
        <a href="#career/planner">Plan study time</a>
      </section>
      {center}
      <div className="career-buttons"><button onClick={()=>location.hash="career/mission/new/application"}>Add application</button><a href="#career/mission/application">View application history</a></div>
      {v.next && (
        <section>
          <h3>Recommended next action</h3>
          <strong>{v.next.title}</strong>
          <p>{v.next.reason}</p>
          <button onClick={() => v.next && openActivity(v.next)}>
            Open recommended activity
          </button>{" "}
          <a href="#career/planner">Place in a study window</a> ·{" "}
          <a href="#tutor">Open study tutor</a>
        </section>
      )}
      {edit && (
        <Editor
          today={v.today}
          key={edit.id ?? edit.kind}
          kind={edit.kind}
          item={v.items.find((i) => i.id === edit.id)}
          revision={v.revision}
          save={save}
          close={() => setEdit(undefined)}
        />
      )}
      <section>
        <h3>Preparation priorities</h3>
        {needed.length === 0 ? (
          <p>
            Select requirements in your career goal to compare them with
            recorded evidence.
          </p>
        ) : (
          needed.map((k) => {
            const lesson = cases.find(
              (c) => c.id.split(":")[0] === (k === "architecture" ? "hld" : k),
            );
            const prompt =
              lesson?.id ??
              {
                communication: "behavior:conflict",
                project: "project:ownership",
                behavior: "behavior:learning",
              }[k];
            const round = prompt
              ? "#career/interviews/practice/" + prompt
              : k === "dsa"
                ? "#dsa/interview"
                : "#career/interviews";
            return (
              <p key={k}>
                <strong>{areas[k as keyof typeof areas]}</strong> ·{" "}
                {v.skills[k]?.at(-1)?.label ?? "Not evaluated"} ·{" "}
                {lesson && (
                  <>
                    <a href={conceptRoute(lesson.id)}>Open practice case</a>{" "}
                    ·{" "}
                  </>
                )}
                <a href={round}>Practice an interview</a> ·{" "}
                <a
                  href={"#career/planner"}
                  onClick={() =>
                    writeLocal(
                      localKey("career-planner-subject"),
                      Object.hasOwn(subjects, k)
                        ? k
                        : k === "architecture"
                          ? "hld"
                          : "interview",
                    )
                  }
                >
                  Plan practice
                </a>
              </p>
            );
          })
        )}
        <details>
          <summary>Inspect skill evidence</summary>
          {Object.entries(v.skills).map(([k, rows]) => (
            <details key={k}>
              <summary>
                {areas[k as keyof typeof areas]} ·{" "}
                {rows.length ? rows.at(-1)?.label : "Not evaluated"}
              </summary>
              {rows.slice(-12).map((r, i) => (
                <p key={i}>
                  {r.label} · {r.source}{" "}
                  {r.destination ? (
                    <button
                      onClick={() =>
                        r.destination &&
                        openActivity({ destination: r.destination })
                      }
                    >
                      Inspect record
                    </button>
                  ) : (
                    <a
                      href={r.route}
                      onClick={() => {
                        if (r.round)
                          writeLocal(localKey("career-round"), r.round);
                      }}
                    >
                      Open workspace
                    </a>
                  )}
                </p>
              ))}
            </details>
          ))}
        </details>
        <button onClick={() => editKind("skill")}>
          Record skill reflection
        </button>
      </section>
      <section>
        <h3>Next confirmed study block</h3>
        {(() => {
          const block = v.blocks
            .filter(
              (b) =>
                b.state === "planned" &&
                Date.parse(b.start) + b.minutes * 60000 > Date.now(),
            )
            .sort((a, b) => a.start.localeCompare(b.start))[0];
          return block ? (
            <p>
              {localTime(block.start, v.availability.zone)} ·{" "}
              {block.titles.join(" → ")}
            </p>
          ) : (
            <p>No upcoming block confirmed.</p>
          );
        })()}
        <a href="#career/planner">View study timeline</a>
      </section>
      <section>
        <h3>Upcoming dates</h3>
        {[
          ...new Set(
            [
              profile?.values["Interview date"],
              v.scheduledInterview,
              ...live
                .filter((i) => i.kind === "application"&&upcoming(i.values))
                .map((i) => i.values["Interview date"]),
            ].filter((d): d is string => !!d && d >= v.today),
          ),
        ]
          .sort()
          .join(" · ") || "No upcoming interview recorded."}
      </section>
      <Select
        name="Show records"
        value={filter}
        options={["Active", "Archived"]}
        onChange={setFilter}
      />
      {(["milestone", "project", "skill"] as const).map(
        (kind) => (
          <section key={kind}>
            <header>
              <h3>{names[kind]} records</h3>
              <button onClick={() => editKind(kind)}>
                Add {names[kind].toLowerCase()}
              </button>
            </header>
            {v.items
              .filter(
                (i) =>
                  i.kind === kind &&
                  i.archived === (filter === "Archived"),
              )
              .map((i) => (
                <details key={i.id}>
                  <summary>
                    {i.values.Name || i.values.Company || i.values.Subject} ·{" "}
                    {i.values.Role ||
                      i.values.State ||
                      i.values.Visibility ||
                      i.values["Self-assessment"]}
                  </summary>
                  <dl>
                    {Object.entries(i.values)
                      .filter(([, x]) => x)
                      .map(([k, x]) => (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd>{x}</dd>
                        </div>
                      ))}
                  </dl>
                  <p>
                    {i.history
                      .map(
                        (h) => h.at.slice(0, 10) + " " + h.changes.join(", "),
                      )
                      .join(" · ")}
                  </p>
                  <button onClick={() => setEdit({ kind, id: i.id })}>
                    Edit record
                  </button>{" "}
                  <button
                    onClick={() =>
                      void save("item", {
                        key: i.id,
                        kind,
                        values: i.values,
                        archived: !i.archived,
                      })
                    }
                  >
                    {i.archived ? "Restore" : "Archive"}
                  </button>{" "}
                  {kind === "project" && !i.archived && (
                    <><a href={"#career/projects/"+i.id}>Open in Project Studio</a>{" "}<button onClick={() => practice(i.id)}>
                      Practice project deep dive
                    </button></>
                  )}
                </details>
              ))}
          </section>
        ),
      )}
    </>
  );
}
