import { useState } from "react";
import {
  bases,
  concerns,
  followUp,
  formats,
  pin,
  trace,
  type PaperValue,
  type Part,
  type Format,
} from "../../api/career/papers";
import {
  labNames,
  projectRoute,
  type Studio,
  type Profile,
} from "../../api/career/studio";
import { api } from "../../utils/storageUtils";
import type { Save, View } from "./shared";
import { Editor, Field, Skills, type Update } from "./StudioEditor";
import { blankPart, guides, outline, suggest } from "./outlines";
import { markdown, projectState } from "./markdown";
import "./portfolio.css";

type Props = {
  project: string;
  p: Studio;
  profile: Profile;
  visibility: string;
  hash: string;
  practice: (id: string) => void;
  revision: number;
  save: Save;
};
type Context = Pick<Props, "p" | "project">;
const date = (at: string) => new Date(at).toLocaleString();
const formatKeys = Object.keys(formats) as Format[];
const visible = (x: PaperValue) => x.sections.filter((s) => s.body.trim());

function Evidence({
  p,
  project,
  x,
  edit,
}: { x: Part; edit?: (patch: Partial<Part>) => void } & Context) {
  const s = x.source,
    t = s && trace(p, s),
    m = t?.stage,
    v = t?.version;
  const current = m && !m.removed;
  return (
    <>
      {edit && (
        <div className="folio-pair">
          <label>
            Milestone
            <select
              value={s?.stage ?? ""}
              onChange={(e) => {
                const next = p.stages.find((a) => a.id === e.target.value);
                edit({ source: next ? pin(next) : null });
              }}
            >
              <option value="">No citation</option>
              {p.stages
                .filter((a) => !a.removed || a.id === s?.stage)
                .map((a) => (
                  <option key={a.id} value={a.id} disabled={!!a.removed}>
                    {a.spec.name}
                  </option>
                ))}
            </select>
          </label>
          {current && (
            <label>
              Supporting artifact
              <select
                value={s?.artifact ?? ""}
                onChange={(e) =>
                  edit({
                    source: pin(
                      m,
                      m.artifacts.find((a) => a.id === e.target.value),
                    ),
                  })
                }
              >
                <option value="">Criterion only</option>
                {m.artifacts
                  .filter((a) => !a.removed || a.id === s?.artifact)
                  .map((a) => (
                    <option key={a.id} value={a.id} disabled={!!a.removed}>
                      {a.versions.at(-1)?.value.title} · v{a.versions.length}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </div>
      )}
      {m && t && s && (
        <div className="ps-prompt">
          <small>Private source · {m.status} now</small>
          <p>
            <strong>{t.spec?.name}</strong> · {t.spec?.criterion}
          </p>
          {v && (
            <>
              <p>
                {v.value.kind} · {v.value.title} · v
                {(t.artifact?.versions.indexOf(v) ?? 0) + 1} · {date(v.at)}
              </p>
              <small>
                {v.value.visibility === "Public reference"
                  ? "Public reference · accessibility unverified"
                  : "Learner artifact · private"}
              </small>
              <details>
                <summary>Inspect cited version</summary>
                <pre>{v.value.body}</pre>
                <p>{v.value.ref}</p>
              </details>
            </>
          )}
          {t.reason && (
            <>
              <p role="alert">{t.reason} The saved text is unchanged.</p>
              {current && (
                <details>
                  <summary>Compare latest source</summary>
                  <p>{m.spec.criterion}</p>
                  {t.artifact && !t.artifact.removed && (
                    <>
                      <pre>{t.artifact.versions.at(-1)?.value.body}</pre>
                      <p>{t.artifact.versions.at(-1)?.value.ref}</p>
                    </>
                  )}
                  {edit && !t.artifact?.removed && (
                    <button
                      onClick={() => edit({ source: pin(m, t.artifact) })}
                    >
                      Use current source
                    </button>
                  )}
                </details>
              )}
            </>
          )}
          {current && (
            <div className="ps-links">
              <a href={projectRoute(project, m.id)}>Open milestone</a>
              <a
                href={
                  "#career/planner?task=" +
                  encodeURIComponent("project/" + project + "/" + m.id)
                }
              >
                Plan review
              </a>
              {m.spec.labs.map((l) => (
                <a key={l} href={"#engineering/" + l}>
                  {labNames[l]}
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Checks({ p, x, kind }: { p: Studio; x: Part; kind: Format }) {
  const warnings = concerns(p, x, kind);
  return warnings.length ? (
    <aside className="folio-checks">
      <strong>Check before sharing</strong>
      <ul>
        {warnings.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
    </aside>
  ) : null;
}

function Composer({
  p,
  project,
  profile,
  x,
  update,
}: { x: PaperValue; update: Update<PaperValue>; profile: Profile } & Context) {
  const [selected, set] = useState("");
  const parts = x.sections,
    i = Math.max(
      0,
      parts.findIndex((s) => s.id === selected),
    ),
    part = parts[i];
  function edit(patch: Partial<Part>) {
    update({
      sections: parts.map((s, j) => (j === i ? { ...s, ...patch } : s)),
    });
  }
  function move(delta: number) {
    const next = [...parts];
    next.splice(i, 1);
    next.splice(i + delta, 0, part);
    set(part.id);
    update({ sections: next });
  }
  const guide = guides[x.kind],
    prompt =
      guide.prompts[
        "s" + i === part.id ? Object.keys(guide.prompts)[i] : part.heading
      ];
  const count = parts.reduce((n, s) => n + s.body.length, 0);
  return (
    <>
      <Field
        label="Document title"
        short
        max={120}
        value={x.title}
        set={(title) => update({ title })}
      />
      {x.kind === "readme" && (
        <div className="ps-links">
          <button onClick={() => update(suggest(x, profile))}>
            Use project brief
          </button>
          <span>
            Fill blank scope sections as proposals. Review private details
            before export.
          </span>
        </div>
      )}
      <div className="folio-layout">
        <div className="folio-list">
          <strong>
            Outline · {visible(x).length}/{parts.length}
          </strong>
          {parts.map((s, j) => (
            <button key={s.id} aria-pressed={j === i} onClick={() => set(s.id)}>
              <span>{j + 1}</span>
              {s.heading || "Untitled"}
              {s.body.trim() && <span aria-label="Includes text">●</span>}
            </button>
          ))}
          <button
            disabled={parts.length >= 30}
            onClick={() => {
              const s = blankPart(crypto.randomUUID(), "New section");
              update({ sections: [...parts, s] });
              set(s.id);
            }}
          >
            + Add section
          </button>
        </div>
        <div className="folio-write" key={part.id}>
          <div className="folio-pair">
            <Field
              label="Section heading"
              value={part.heading}
              max={120}
              short
              set={(heading) => edit({ heading })}
            />
            <label>
              Claim basis
              <select
                value={part.basis}
                onChange={(e) =>
                  edit({ basis: e.target.value as Part["basis"] })
                }
              >
                {bases.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </label>
          </div>
          <p>
            {typeof prompt === "string"
              ? prompt
              : "Describe one claim and identify what would support or limit it."}
          </p>
          <Field
            label="Section text"
            max={12000}
            value={part.body}
            tip="Write in Markdown. Leave out secrets, personal data and internal URLs."
            set={(body) => edit({ body })}
          />
          <Evidence p={p} project={project} x={part} edit={edit} />
          <Checks p={p} x={part} kind={x.kind} />
          <details>
            <summary>Organize this section</summary>
            <button disabled={!i} onClick={() => move(-1)}>
              Move earlier
            </button>
            <button disabled={i === parts.length - 1} onClick={() => move(1)}>
              Move later
            </button>
            <button
              disabled={parts.length === 1}
              onClick={() => {
                if (
                  !part.body ||
                  confirm(
                    "Remove this section from the draft? Previous saved versions remain.",
                  )
                ) {
                  update({ sections: parts.filter((s) => s !== part) });
                  set("");
                }
              }}
            >
              Remove section
            </button>
          </details>
        </div>
      </div>
      <p>
        {count.toLocaleString()} / 36,000 characters · Empty sections stay out
        of the preview. Use one claim per section.
      </p>
      <details>
        <summary>Related concepts and evidence standards</summary>
        <Skills ids={guide.skills} />
        <p>
          Use Proposed for planned work. Separate recollection and simulation
          from actual measurements. A citation identifies supporting material.
          Provider verification and independent assessment are unavailable here.
        </p>
      </details>
    </>
  );
}

function Download({
  project,
  p,
  x,
  revision,
}: {
  project: string;
  p: Studio;
  x: PaperValue;
  revision: number;
}) {
  const [ids, set] = useState<string[]>([]),
    [redact, mask] = useState(""),
    [approved, approve] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  let preview: ReturnType<typeof markdown> | undefined,
    issue = "";
  try {
    preview = markdown(p, x, ids, redact.split("\n"));
  } catch (e) {
    issue = (e as Error).message;
  }
  async function download() {
    if (!approved || !preview || busy) return;
    wait(true);
    fail("");
    try {
      const latest = await api<View>("/api/career", { cache: "no-store" });
      if (
        latest.revision !== revision ||
        !latest.items.some((item) => item.id === project && !item.archived) ||
        JSON.stringify(latest.studios?.[project]) !== JSON.stringify(p)
      )
        throw Error(
          "Workspace changed. Reload and review the latest evidence before downloading.",
        );
      const url = URL.createObjectURL(
        new Blob([preview.output], { type: "text/markdown;charset=utf-8" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = preview.file;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      approve(false);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section>
      <h2>Review Markdown export</h2>
      <p>
        Approve each section you intend to share. The title and work status are
        included. Source records, citations, notes and history stay private.
        Review your own text for confidential details.
      </p>
      <fieldset disabled={busy} className="folio-approve">
        {visible(x).map((s) => (
          <div key={s.id}>
            <label>
              <input
                type="checkbox"
                checked={ids.includes(s.id)}
                onChange={(e) => {
                  set(
                    e.target.checked
                      ? [...ids, s.id]
                      : ids.filter((k) => k !== s.id),
                  );
                  approve(false);
                }}
              />
              Include {s.heading} · {s.basis}
            </label>
            <Checks p={p} x={s} kind={x.kind} />
          </div>
        ))}
        <Field
          label="Redact exact text"
          value={redact}
          tip="One phrase per line. Only the download changes."
          set={(s) => {
            mask(s);
            approve(false);
          }}
        />
        {issue && <p role="status">{issue}</p>}
        {preview && (
          <>
            <h3>Exact preview · {preview.file}</h3>
            <pre className="folio-code">{preview.output}</pre>
            <label>
              <input
                type="checkbox"
                checked={approved}
                onChange={(e) => approve(e.target.checked)}
              />
              I reviewed each claim and cleared this exact text for local
              export.
            </label>
            <div>
              <button
                className="ps-main"
                disabled={!approved}
                onClick={() => void download()}
              >
                Download {preview.file}
              </button>
            </div>
          </>
        )}
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
export function Portfolio({
  project,
  p,
  profile,
  hash,
  revision,
  save,
  practice,
  visibility,
}: Props) {
  const home = projectRoute(project, "docs"),
    [, , , , key, mode] = hash.split("/");
  const papers = p.papers ?? [],
    paper = papers.find((d) => d.id === key && !d.removed);
  const last = paper?.versions.at(-1);
  const initial =
    last?.value ??
    (key === "new" && Object.hasOwn(formats, mode)
      ? outline(mode as Format)
      : undefined);
  const banner = (
    <div className="ps-links">
      <small>
        Private workspace ·{" "}
        {visibility && visibility !== "Private"
          ? visibility + " project · "
          : ""}
        {projectState(p)}
      </small>
      {key && <a href={home}>All documents</a>}
    </div>
  );
  const write = (data: Record<string, unknown>) =>
    save("studio", { project, ...data }, revision);
  const actions = (
    <div className="ps-links">
      <button onClick={() => practice(project)}>Start project interview</button>
      <a href="#tutor">Review with Tutor</a>
    </div>
  );
  if (!key)
    return (
      <>
        {banner}
        <section className="career-lead">
          <h2>Documentation & portfolio</h2>
          <p>
            Write from a milestone, trace a decision or rehearse a claim.
            Everything starts private. Select the exact sections to download
            when you’re ready.
          </p>
          <div className="folio-start">
            {formatKeys.map((k) => (
              <a key={k} href={home + "/new/" + k}>
                {formats[k][0]}
                <span aria-hidden="true">＋</span>
              </a>
            ))}
          </div>
        </section>
        <h3>Saved documents</h3>
        {!papers.some((d) => !d.removed) && (
          <p>
            Choose an outline above. Return to the same outline to resume a
            local draft.
          </p>
        )}
        {papers
          .filter((d) => !d.removed)
          .map((d) => {
            const v = d.versions.at(-1)!;
            const issues = visible(v.value).filter(
              (s) => s.source && trace(p, s.source).reason,
            );
            return (
              <section key={d.id}>
                <small>
                  {formats[v.value.kind][0]} · v{d.versions.length} ·{" "}
                  {date(v.at)}
                </small>
                <h3>
                  <a href={home + "/" + d.id}>{v.value.title}</a>
                </h3>
                {issues.length > 0 && (
                  <p>Changed sources · {issues.length} sections need review</p>
                )}
                <div className="ps-links">
                  <a href={home + "/" + d.id + "/edit"}>Edit draft</a>
                  <a href={home + "/" + d.id + "/export"}>Review export</a>
                </div>
              </section>
            );
          })}
        <details>
          <summary>Milestones and source inventory</summary>
          {p.stages
            .filter((m) => !m.removed)
            .map((m) => (
              <div key={m.id}>
                <a href={projectRoute(project, m.id)}>{m.spec.name}</a> ·{" "}
                {m.status}
                <p>{m.spec.criterion}</p>
                {m.artifacts
                  .filter((a) => !a.removed)
                  .map((a) => (
                    <p key={a.id}>
                      {a.versions.at(-1)?.value.title} ·{" "}
                      {a.versions.at(-1)?.value.kind} · v{a.versions.length}
                    </p>
                  ))}
              </div>
            ))}
          {!p.stages.length && (
            <a href={projectRoute(project, "add")}>
              Add a milestone to cite evidence
            </a>
          )}
        </details>
        {papers
          .filter((d) => d.removed)
          .map((d) => (
            <details key={d.id}>
              <summary>Retired · {d.versions.at(-1)?.value.title}</summary>
              {d.versions.map((v) => (
                <pre key={v.id}>{JSON.stringify(v.value, null, 2)}</pre>
              ))}
            </details>
          ))}
        {actions}
      </>
    );
  if (!initial)
    return (
      <>
        {banner}
        <p>Document unavailable. Check the project or its retired documents.</p>
      </>
    );
  if (!paper || !last || mode === "edit")
    return (
      <>
        {banner}
        <h2>{formats[initial.kind][0]}</h2>
        <Editor
          initial={initial}
          slot={hash}
          version={last?.id}
          label="Save document version"
          validate={(x) => {
            if (!x.title.trim()) return "Add a document title.";
            if (!visible(x).length)
              return "Write at least one section to save a version.";
            const empty = x.sections.findIndex((s) => !s.heading.trim());
            if (empty !== -1)
              return "Add a heading for section " + (empty + 1) + ".";
            if (x.sections.reduce((n, s) => n + s.body.length, 0) > 36000)
              return "Shorten the text to 36,000 characters before saving.";
            if (last && JSON.stringify(x) === JSON.stringify(last.value))
              return "This version is up to date.";
            return "";
          }}
          existing={(id) =>
            !paper && papers.some((d) => d.id === id)
              ? home + "/" + id
              : undefined
          }
          submit={async (value, id) => {
            const target = paper?.id ?? id;
            const ok = await write({
              op: "paper",
              key: target,
              base: last?.id ?? "",
              value,
            });
            if (ok) location.hash = home + "/" + target;
            return ok;
          }}
        >
          {(x, update) => (
            <Composer
              p={p}
              project={project}
              profile={profile}
              x={x}
              update={update}
            />
          )}
        </Editor>
      </>
    );
  const url = home + "/" + paper.id;
  return (
    <>
      {banner}
      <section className="career-lead">
        <small>
          {formats[initial.kind][0]} · v{paper.versions.length} · Saved to
          server
        </small>
        <h2>{initial.title}</h2>
        <div className="ps-links">
          <a href={url + "/edit"}>Edit document</a>
          {mode === "export" ? (
            <a href={url}>Back to document</a>
          ) : (
            <a className="ps-main" href={url + "/export"}>
              Preview & export
            </a>
          )}
        </div>
      </section>
      {mode === "export" ? (
        <Download
          project={project}
          key={revision}
          p={p}
          x={initial}
          revision={revision}
        />
      ) : (
        <>
          {visible(initial).map((s) => (
            <section key={s.id}>
              <small>{s.basis}</small>
              <h3>{s.heading}</h3>
              <pre className="folio-code">{s.body}</pre>
              <Evidence p={p} project={project} x={s} />
              <Checks p={p} x={s} kind={initial.kind} />
              <details>
                <summary>Rehearse this claim</summary>
                <p>{followUp(p, s)}</p>
                <p>
                  Close these notes and explain your own role from memory. This
                  is ungraded practice.
                </p>
              </details>
            </section>
          ))}
          {actions}
          <Skills ids={guides[initial.kind].skills} />
          <details>
            <summary>Version history · {paper.versions.length}</summary>
            {paper.versions
              .slice()
              .reverse()
              .map((v, i) => (
                <details key={v.id}>
                  <summary>
                    v{paper.versions.length - i} · {date(v.at)} ·{" "}
                    {v.value.title}
                  </summary>
                  {visible(v.value).map((s) => (
                    <div key={s.id}>
                      <p>
                        {s.heading} · {s.basis}
                      </p>
                      <pre>{s.body}</pre>
                      <Evidence p={p} project={project} x={s} />
                    </div>
                  ))}
                </details>
              ))}
            <button
              onClick={async () => {
                if (
                  confirm(
                    "Retire this document? Its private version history will remain available.",
                  ) &&
                  (await write({ op: "retire-paper", key, base: last.id }))
                )
                  location.hash = home;
              }}
            >
              Retire document
            </button>
          </details>
        </>
      )}
    </>
  );
}
