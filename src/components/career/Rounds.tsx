import { InterviewPreparation } from "./InterviewPreparation";
import {SqlLaunch} from "../postgres/Launch";
import {Coding} from "../code/Launch";
import {ExternalSetup} from "./External";
import {DefenseSetup,DefenseRound} from "./Defense";
import { api } from "../../utils/storageUtils";
import { readLocal, writeLocal, localKey } from "../../utils/drafts";
import { useState, useEffect } from "react";
import { studioSubjects } from "../../api/tutor/contract";
import {
  roundModes,
  lenses,
  levels,
  type Values,
} from "../../api/career/contract";
import {
  defaultConfig,
  Select,
  useDraft,
  type Save,
  type View,
} from "./shared";
const topicNames = {
  java: "Core Java",
  ...studioSubjects,
  project: "Project discussion",
  behavior: "Behavioral and HR",
};
type R = View["rounds"][number];
function Question({
  r,
  q,
  save,
  revision,
  expired,
}: {
  r: R;
  q: R["questions"][number];
  save: Save;
  revision: number;
  expired: boolean;
}) {
  const synced = r.drafts[q.id];
  const [draft, set, clear] = useDraft("response/" + r.id + "/" + q.id, {
    text: synced?.text ?? "",
    confidence: synced?.confidence ?? "Unrated",
    base: synced?.version ?? "",
  });
  const stale =
    (draft.base ?? "") !== (synced?.version ?? "") &&
    draft.text !== synced?.text;
  const [reflection, reflect, clean] = useDraft(
    "reflection/" + r.id + "/" + q.id,
    "",
  );
  const a = r.answers[q.id];
  const [follow, setFollow, clearFollow] = useDraft(
    "followup/" + r.id + "/" + q.id,
    "",
  );
  return (
    <article>
      <small>{q.kind === "public-practice" ? "Public lesson practice" : "Protected interview case"}
        {r.prior.includes(q.id) || r.reveals.includes(q.id) ? " · Previously exposed" : q.previouslyPracticed && !a ? " · Previously practiced" : ""}</small>
      <h3>{q.prompt}</h3>{r.finished&&<><SqlLaunch topic={q.id}/><Coding topic={q.id}/></>}
      {r.finished&&<p><a style={{color:"var(--accent)"}} href={"#knowledge/"+q.id}>Explore related concepts and review</a></p>}
      {a ? (
        <>
          <small>
            {a.exposed
              ? "Previously exposed"
              : a.assisted
                ? "Guided response"
                : q.kind === "public-practice" ? "Unaided practice response" : "Independent response"}{" "}
            · {a.confidence} · Ungraded
          </small>
          <p className="answer">{a.text}</p>
          {draft.text && draft.text !== a.text && (
            <details>
              <summary>Recover unsent local draft</summary>
              <p className="answer">{draft.text}</p>
            </details>
          )}
        </>
      ) : !r.finished && !expired ? (
        <>
          <label>
            Your response
            <textarea
              maxLength={5000}
              value={draft.text}
              onChange={(e) =>
                set({
                  ...draft,
                  base:
                    synced?.text === draft.text ? synced.version : draft.base,
                  text: e.target.value,
                })
              }
            />
          </label>
          <Select
            name="Confidence"
            options={["Unrated", "Certain", "Uncertain"]}
            value={draft.confidence}
            onChange={(confidence) => set({ ...draft, confidence })}
          />
          {!q.hint && (
            <button
              onClick={() => void save("hint", { round: r.id, key: q.id })}
            >
              Request hint
            </button>
          )}{" "}
          {stale && (
            <details open>
              <summary>Compare the newer saved draft</summary>
              <p className="answer">{synced?.text}</p>
              <button
                onClick={() =>
                  set({
                    text: synced?.text ?? "",
                    confidence: synced?.confidence ?? "Unrated",
                    base: synced?.version ?? "",
                  })
                }
              >
                Use saved draft
              </button>
              <button
                onClick={() => set({ ...draft, base: synced?.version ?? "" })}
              >
                Keep my edited text
              </button>
            </details>
          )}
          <button
            disabled={
              stale ||
              !draft.text.trim() ||
              (synced?.text === draft.text &&
                synced.confidence === draft.confidence)
            }
            onClick={() =>
              void save("draft", {
                round: r.id,
                key: q.id,
                text: draft.text,
                confidence: draft.confidence,
                base: synced?.version ?? "",
              })
            }
          >
            Save draft across devices
          </button>
          {synced && (
            <small>
              Server draft saved · {new Date(synced.at).toLocaleString()}
            </small>
          )}{" "}
          <button
            className="primary-btn"
            disabled={stale || !draft.text.trim()}
            onClick={async () => {
              if (
                await save(
                  "answer",
                  {
                    round: r.id,
                    key: q.id,
                    text: draft.text,
                    confidence: draft.confidence,
                  },
                  revision,
                )
              )
                clear();
            }}
          >
            Submit first response
          </button>
        </>
      ) : (
        <p>Unanswered</p>
      )}
      {!q.reference && !r.finished && !expired && (
        <details>
          <summary>{a ? "Compare your response" : "Reveal before answering"}</summary>
          <button
            onClick={() => void save("reveal", { round: r.id, key: q.id })}
          >
            {a ? "Open reference and follow-up" : "Reveal and mark as exposed"}
          </button>
        </details>
      )}
      {q.hint && <p>{q.hint}</p>}
      {q.reference && (
        <details>
          <summary>Reference and follow-up</summary>
          <p>{q.reference}</p>
          <strong>Authored follow-up</strong>
          <p>{q.follow}</p>
          {r.finished &&
            (r.followups[q.id] ? (
              <p>Follow-up response · {r.followups[q.id]}</p>
            ) : (
              <label>
                Your follow-up response
                <textarea
                  value={follow}
                  maxLength={5000}
                  onChange={(e) => setFollow(e.target.value)}
                />
                <button
                  disabled={!follow.trim()}
                  onClick={async () => {
                    if (
                      await save("followup", {
                        round: r.id,
                        key: q.id,
                        text: follow,
                      })
                    )
                      clearFollow();
                  }}
                >
                  Save ungraded follow-up
                </button>
              </label>
            ))}
          {q.route && <a href={q.route}>Review the learning objective</a>}
          {q.prerequisites?.map((p) => (
            <p key={p.id}>
              <a href={p.route}>Revisit prerequisite · {p.id}</a>
            </p>
          ))}
        </details>
      )}
      {r.finished &&
        (r.reviews[q.id] ? (
          <p>Self-review · {r.reviews[q.id]}</p>
        ) : (
          <details>
            <summary>Record self-review</summary>
            <label>
              Strength, improvement or misconception
              <textarea
                maxLength={2400}
                value={reflection}
                onChange={(e) => reflect(e.target.value)}
              />
            </label>
            <button
              disabled={!reflection.trim()}
              onClick={async () => {
                if (
                  await save("reflection", {
                    round: r.id,
                    key: q.id,
                    text: reflection,
                  })
                )
                  clean();
              }}
            >
              Confirm reflection
            </button>
          </details>
        ))}
    </article>
  );
}
export function Rounds({
  v,
  save,
  project,
  native,
}: {
  v: View;
  save: Save;
  project: string;
  native: (k: string, id?: string) => void;
}) {
  const [, , route, target, slot]=location.hash.split("/");
  const selectedRound=route==="round" ? target : undefined;
  const [config, set] = useState<Values>({
      ...defaultConfig,
      ...(project ? { Mode: "Project deep dive", Subjects: "project" } : {}),
    }),
    [linked, link] = useState(project),
    [selected, setSelected] = useState(() =>
      selectedRound || (project ? "new" : (readLocal<string>(localKey("career-round")) ?? "")),
    ),
    [clock, tick] = useState(Date.now());
  const now = v.serverNow+Math.max(0,clock-v.receivedAt);
  const select = (id: string) => {
    writeLocal(localKey("career-round"), id);
    setSelected(id);
  };
  const readPrompt = () =>
    /^#career\/interviews\/practice\/([a-z]+:[a-z-]+)$/.exec(
      location.hash,
    )?.[1];
  const [requested, request] = useState(readPrompt);
  const [preview, showPreview] = useState(""),
    [previewError, showError] = useState("");
  useEffect(() => {
    const update = () => {
      request(readPrompt());
      if (!readPrompt())
        setSelected(/^#career\/interviews\/round\/([a-f0-9-]+)\//.exec(location.hash)?.[1] ?? readLocal<string>(localKey("career-round")) ?? "");
    };
    window.addEventListener("hashchange", update);
    window.addEventListener("decision-started",update);
    return () => {
      window.removeEventListener("hashchange", update);
      window.removeEventListener("decision-started",update);
    };
  }, []);
  useEffect(() => {
    showPreview("");
    showError("");
    if (!requested) return;
    const c = new AbortController();
    api<{ title: string }>("/api/career/prompt/" + requested, {
      signal: c.signal,
    })
      .then((r) => showPreview(r.title))
      .catch((e) => {
        if (!c.signal.aborted) showError(e.message);
      });
    return () => c.abort();
  }, [requested]);
  const [idx, go] = useState(selectedRound ? Number(slot) : 0);
  const [focus, focusRound] = useState(false);
  const active =
    v.rounds.find((r) => r.id === selected) ??
    (!selected
      ? (v.rounds.filter((r) => !r.finished).at(-1) ?? v.rounds.at(-1))
      : undefined);
  useEffect(() => {
    if (!active?.end || active.finished) return;
    const update=()=>tick(Date.now());
    const i = setInterval(update, 1000);
    document.addEventListener("visibilitychange",update);
    return () => {clearInterval(i);document.removeEventListener("visibilitychange",update);};
  }, [active?.end, active?.finished]);
  const patch = (k: string, x: string) => set({ ...config, [k]: x });
  useEffect(() => {
    if (!focus) return;
    const exit = (e: KeyboardEvent) => {
      if (e.key === "Escape") focusRound(false);
    };
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, [focus]);
  if (route==="decision" && v.defenseCases.some(c=>c.key===target)) return <DefenseSetup v={v} save={save} initial={target} project={slot}/>;
  if (route==="external" && v.externalCases.some(c=>c.key===target)) return <ExternalSetup v={v} save={save} initial={target}/>;
  if (requested)
    return (
      <section className="career-lead">
        <small>Interview Lab · Question practice</small>
        <h2>{preview || "Opening practice question…"}</h2>
        {previewError && <p role="alert">{previewError}</p>}
        {preview && (
          <button
            className="primary-btn"
            onClick={async () => {
              if (
                await save("round", {
                  config: {
                    ...defaultConfig,
                    Minutes: "0",
                    Subjects: requested.split(":")[0],
                  },
                  project: "",
                  question: requested,
                })
              ) {
                go(0);
                setSelected(/^#career\/interviews\/round\/([a-f0-9-]+)\//.exec(location.hash)?.[1] ?? readLocal<string>(localKey("career-round")) ?? "");
              }
            }}
          >
            Start this question
          </button>
        )}{" "}
        <a href="#career/interviews">Other interview modes</a>
      </section>
    );
  const expired = !!active?.end && Date.parse(active.end) <= now;
  return (
    <>
      <section
        className="career-lead"
        hidden={!!active && !active.finished && focus}
      >
        <a href="#career/assessments">Assessment sessions</a>
        {!active && <> · <a href="#career/projects/fde">Timed customer discovery</a></>}
        <h2>{active ? active.config.Mode : "Choose a round"}</h2>
        <p>
          {active
            ? "First submissions are locked. Written responses use self-review."
            : "Practice one explanation, rehearse a timed case, or assemble a mixed round."}
        </p>
        <div className="career-buttons">
          {[
            ["dsa", "DSA coding round"],
            ["core", "Core Java assessment"],
            ["collections", "Collections assessment"],
          ].map(([k, label]) => (
            <button key={k} onClick={() => native(k)}>
              {label}
            </button>
          ))}
        </div>
      </section>
      {!active && <InterviewPreparation />}
      {active ? (
        <section>
          <header>
            <strong>
              {active.defense?.external ? active.config.Mode : active.ids.length+" "+(active.ids.length===1?"question":"questions")} ·{" "}
              {active.finished
                ? "Finished"
                : !active.end
                  ? "Untimed"
                  : expired
                    ? "Time elapsed"
                    : active.defense?.external
                      ? new Date(Math.ceil((Date.parse(active.end)-now)/1000)*1000).toISOString().slice(11,19)+" remaining"
                    : Math.ceil((Date.parse(active.end) - now) / 60000) +
                      " min remaining"}
            </strong>
            {!active.finished && (
              <button aria-pressed={focus} onClick={() => focusRound(!focus)}>
                {focus ? "Exit focused writing" : "Focus on response"}
              </button>
            )}
            <button onClick={() => select("new")}>Round setup</button>
          </header>
          {active.defense ? <DefenseRound v={v} key={active.id} r={active} save={save} expired={expired}/> : <>
          {active.finished && (
            <section className="round-debrief">
              <h2>Round debrief</h2>
              <p>
                {Object.keys(active.answers).length} of {active.ids.length}{" "}
                responses submitted. Select a question to compare your first
                response with the reference or save a reflection.
              </p>
              {active.questions.find((q) => q.route)?.route ? (
                <a
                  href={active.questions.find((q) => q.route)!.route + "/quick"}
                >
                  Revise a concept from this round →
                </a>
              ) : (
                <a href="#theory/curriculum">Choose a technical follow-up →</a>
              )}
            </section>
          )}
          {active.config.Mode === "Full mock" && (
            <details>
              <summary>Native coding and scored Java sections</summary>
              <p>
                Open a native lab for a separate scored or coding section. Use
                the same running mock deadline. Explicitly link a completed
                section to include its evidence.
              </p>
              {v.native
                .filter(
                  (i) =>
                    i.at >= active.start &&
                    i.finished &&
                    i.finished <=
                      (active.finished ||
                        active.end ||
                        new Date().toISOString()),
                )
                .map((i) => (
                  <div key={i.id}>
                    <button
                      onClick={() =>
                        native(
                          i.content.startsWith("dsa")
                            ? "dsa"
                            : i.content.startsWith("core")
                              ? "core"
                              : "collections",
                          i.id,
                        )
                      }
                    >
                      Inspect {i.content} · {i.correct} correct
                    </button>
                    {active.sections.includes(i.id)
                      ? "Linked section"
                      : !active.finished &&
                        !expired && (
                          <button
                            onClick={() =>
                              void save("link", {
                                round: active.id,
                                session: i.id,
                              })
                            }
                          >
                            Link section
                          </button>
                        )}
                  </div>
                ))}
            </details>
          )}
          {active.project && (
            <details>
              <summary>Private project context</summary>
              {Object.entries(
                v.items.find((i) => i.id === active.project)?.values ?? {},
              )
                .filter(([, x]) => x)
                .map(([k, x]) => (
                  <p key={k}>
                    {k} · {x}
                  </p>
                ))}
            </details>
          )}
          <label>
            Question
            <select
              value={Math.min(idx, active.ids.length - 1)}
              onChange={(e) => go(+e.target.value)}
            >
              {active.ids.map((k, i) => (
                <option key={k} value={i}>
                  {i + 1} of {active.ids.length}
                  {active.answers[k] ? " · submitted" : ""}
                </option>
              ))}
            </select>
          </label>
          <Question
            key={active.id + active.ids[Math.min(idx, active.ids.length - 1)]}
            r={active}
            q={active.questions[Math.min(idx, active.ids.length - 1)]}
            save={save}
            revision={v.revision}
            expired={expired}
          />
          {active.finished ? (
            <p>
              {Object.keys(active.answers).length} responses ·{" "}
              {
                Object.entries(active.answers).filter(
                  ([id, a]) => active.questions.find(q => q.id === id)?.kind === "protected-case" && !a.assisted && !a.exposed,
                ).length
              }{" "}
              independent protected responses · {Object.keys(active.reviews).length} self-reviews
            </p>
          ) : (
            <details>
              <summary>Finish round</summary>
              <p>Close this round and release all remaining references?</p>
              <button onClick={() => void save("finish", { round: active.id })}>
                Confirm finish
              </button>
            </details>
          )}
          </>}
        </section>
      ) : (
        <section>
          <ExternalSetup v={v} save={save}/>
          <DefenseSetup project={project} v={v} save={save}/>
          <h3>Configure practice</h3>
          <div className="career-grid">
            {[
              ["Mode", roundModes],
              ["Level", levels],
              ["Experience lens", lenses],
              ["Guidance", ["Independent", "Guided"]],
            ].map(([k, o]) => (
              <Select
                key={String(k)}
                name={String(k)}
                value={config[String(k)]}
                options={o as string[]}
                onChange={(x) => patch(String(k), x)}
              />
            ))}
            {["Minutes", "Questions"].map((k) => (
              <label key={k}>
                {k}
                <input
                  type="number"
                  min={k === "Minutes" ? 0 : 1}
                  max={k === "Minutes" ? 120 : 16}
                  value={config[k]}
                  onChange={(e) => patch(k, e.target.value)}
                />
              </label>
            ))}
          </div>
          <small>
            Level uses editorial curriculum categories. Timers run through
            interruptions. Zero minutes gives untimed practice.
          </small>
          {["System design", "Project deep dive", "Behavioral"].includes(
            config.Mode,
          ) ? (
            <p>Subjects follow the selected round.</p>
          ) : (
            <fieldset>
              <legend>Subjects</legend>
              {Object.entries(topicNames).map(([k, t]) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    checked={config.Subjects.split(",").includes(k)}
                    onChange={(e) =>
                      patch(
                        "Subjects",
                        (e.target.checked
                          ? [...config.Subjects.split(",").filter(Boolean), k]
                          : config.Subjects.split(",").filter((x) => x !== k)
                        ).join(","),
                      )
                    }
                  />
                  {t}
                </label>
              ))}
            </fieldset>
          )}
          <Select
            name="Project context"
            options={Object.fromEntries([
              ["", "No linked project"],
              ...v.items
                .filter((i) => i.kind === "project" && !i.archived)
                .map((i) => [i.id, i.values.Name]),
            ])}
            value={linked}
            onChange={link}
          />
          <button
            className="primary-btn"
            onClick={async () => {
              if (await save("round", { config, project: linked })) {
                go(0);
                select("");
              }
            }}
          >
            Start interview
          </button>
          <details>
            <summary>Custom presets</summary>
            <label>
              Preset name
              <input
                value={config.Name}
                onChange={(e) => patch("Name", e.target.value)}
              />
            </label>
            <button
              disabled={!config.Name.trim()}
              onClick={() =>
                void save("item", {
                  kind: "preset",
                  key: crypto.randomUUID(),
                  archived: false,
                  values: config,
                })
              }
            >
              Save preset
            </button>
            {v.items
              .filter((i) => i.kind === "preset" && !i.archived)
              .map((i) => (
                <button key={i.id} onClick={() => set({ ...i.values })}>
                  {i.values.Name}
                </button>
              ))}
          </details>
        </section>
      )}
      <section hidden={!!active && !active.finished && focus}>
        <h3>Round history</h3>
        {v.native.map((i) => (
          <p key={i.id}>
            <button
              onClick={() =>
                native(
                  i.content.startsWith("dsa")
                    ? "dsa"
                    : i.content.startsWith("core")
                      ? "core"
                      : "collections",
                  i.id,
                )
              }
            >
              {i.content} · {i.at.slice(0, 10)} ·{" "}
              {i.finished ? "Review" : "Resume"}
            </button>
            {i.finished && (
              <small>
                {i.correct} correct · {i.incorrect} incorrect objective checks
              </small>
            )}
          </p>
        ))}
        {!v.rounds.length && (
          <p>
            Your written rounds appear here. Coding and Java assessments retain
            their histories in their respective labs.
          </p>
        )}
        {v.rounds
          .slice()
          .reverse()
          .map((r) => (
            <button
              key={r.id}
              onClick={() => {
                select(r.id);
                go(0);
              }}
            >
              {r.decision?.area??r.config.Mode} · {r.start.slice(0, 10)} ·{" "}
              {r.finished ? "Review" : "Resume"}
            </button>
          ))}
      </section>
    </>
  );
}
