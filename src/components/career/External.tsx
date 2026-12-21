import {machineFor} from "../../api/career/machineIndex";
import { useState } from "react";
import { testResults, type WorkReport } from "../../api/career/contract";
import { resolveLink, projectRoute } from "../../api/career/studio";
import { reportOptions, mistakeCategories } from "../../api/attempt";
import type { View, Save } from "./shared";

export function ExternalSetup({ v, save, initial }: { v: View; save: Save;initial?:string }) {
  const [task, choose] = useState(v.externalCases.find(t=>t.key===initial)??v.externalCases[0]);
  const design=task.mode==="System design";
  const [minutes, time] = useState(machineFor(task.key)?.minutes??45);
  const ongoing=[...v.rounds].reverse().find(r=>r.defense?.external && r.ids[0]===task.key && !r.finished);
  const [guided, guide] = useState(false);
  return (
    <article className="decision">
      <h3>{design?"System design interview":"External coding rehearsal"}</h3>
      {design?<p>Estimate first, defend a design and adapt to a surprise. Reserve a third of the time for the change. Prior comparisons count as help.</p>:<p>
        Lock your plan, implement and test {task.key.startsWith("lld:")?"in Java here or in your editor":"in your editor"}, then handle one
        change. Reserve the last third of the timer for that change. The clock
        keeps running while you are away.
      </p>}
      <div className="career-grid">
        <label>
          Problem or repository brief
          <select
            aria-label="External task"
            value={task.key}
            onChange={(e) => {
              const next = v.externalCases.find(
                (x) => x.key === e.target.value,
              )!;
              choose(next);
              time(machineFor(next.key)?.minutes??(next.mode === "Machine coding" ? 90 : 45));
            }}
          >
            {v.externalCases.map((x) => (
              <option key={x.key} value={x.key}>
                {x.area}
              </option>
            ))}
          </select>
        </label>
        <label>
          Minutes
          <select
            aria-label="External minutes"
            value={minutes}
            onChange={(e) => time(+e.target.value)}
          >
            {[15, 30, 45, 60, 90, 120].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        <input
          type="checkbox"
          checked={guided}
          onChange={(e) => guide(e.target.checked)}
        />
        {design?"Guided system design":"Guided external practice"}
      </label>
      {v.rounds.some((r) => r.defense?.external && r.ids[0] === task.key) && (
        <p>
          {ongoing && <><a href={"#career/interviews/round/"+ongoing.id+"/0"}>Resume saved round</a> · </>}
          Starting another attempt records prior exposure.
        </p>
      )}
      <div>
        <button
          onClick={() =>
            void save("defense", {
              op: "start",
              external: true,
              edition: 1,
              key: task.key,
              minutes,
              guided,
            })
          }
        >
          Start timed {task.mode.toLowerCase()}
        </button>
      </div>
    </article>
  );
}

export function Brief({
  r,
  changed = false,
}: {
  r: View["rounds"][number];
  changed?: boolean;
}) {
  const c = r.decision!;
  const design=r.ids[0].startsWith("hld:");
  function download() {
    const text = [
      c.area + " · edition 1",
      c.stem,
      ...c.acceptance!,
      ...(changed ? ["Changed requirement", c.prompt] : []),
      design?"Defend your proposal and explain the trade-off.":"Return to Interview Lab to record the tests you ran, failures and trade-offs.",
    ].join("\n\n");
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = changed ? "changed-brief.txt" : "coding-brief.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  return (
    <>
      {!changed && (
        <>
          <strong>Clarifications and acceptance criteria</strong>
          <ul>
            {c.acceptance!.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p>
            Deadline · {new Date(r.end).toLocaleString()}. Return through
            Interview Lab → Round history. {!design && <>After locking your plan, open the in-platform Java workspace. Use synthetic inputs only.</>}
          </p>
        </>
      )}
      <div className="career-buttons">
        <button onClick={download}>
          {changed ? "Download changed brief" : design?"Download design brief":"Download coding brief"}
        </button>
        {!design && !r.finished && (
          <a
            href="https://vscode.dev/"
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
          >
            Open external editor in new tab
          </a>
        )}
      </div>
      {design?changed?null:<a href={"#learn/topic/"+r.ids[0]+"/arch-"+r.ids[0].slice(4)+"-write"}>Open architecture workspace</a>:<small>
        Only the authored task goes into the text file. No work is sent to the
        editor. Only protected Java submissions receive execution evidence.
      </small>}
    </>
  );
}

export const emptyWork: WorkReport = {
  implementation: "",
  edgeCases: "",
  outcome: "No run reported",
  mistake: "",
  ref: "",
  citation: null,
};
export function ReportFields({
  v,
  work,
  update,
}: {
  v: View;
  work: WorkReport;
  update: (next: WorkReport) => void;
}) {
  const links = v.items.flatMap((i) =>
    i.kind === "project" && !i.archived
      ? (v.studios?.[i.id]?.stages ?? []).flatMap((s) =>
          s.removed
            ? []
            : s.artifacts.flatMap((a) => {
                if (a.removed) return [];
                const rev = a.versions.at(-1)!;
                return [
                  {
                    title: [
                      i.values.Name,
                      s.spec.name,
                      rev.value.title,
                      "v" + a.versions.length,
                    ].join(" · "),
                    citation: {
                      project: i.id,
                      stage: s.id,
                      artifact: a.id,
                      version: rev.id,
                    },
                  },
                ];
              }),
        )
      : [],
  );
  const stale =
    work.citation &&
    !links.some((l) => l.citation.version === work.citation?.version);
  return (
    <>
      <p>
        Record what you actually tried, including incomplete work. These notes are self-reported. Only submissions in the Java workspace produce verified test results.
      </p>
      <div className="career-grid">
        <label>
          Local tests
          <select
            aria-label="Local tests"
            value={work.outcome}
            onChange={(e) =>
              update({
                ...work,
                outcome: e.target.value as WorkReport["outcome"],
              })
            }
          >
            {testResults.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        {(["implementation", "edgeCases"] as const).map((field) => (
          <label key={field}>
            {field === "edgeCases" ? "Edge cases" : "Implementation"}
            <select
              aria-label={
                field === "edgeCases" ? "Edge cases" : "Implementation"
              }
              value={work[field]}
              onChange={(e) => update({ ...work, [field]: e.target.value })}
            >
              <option value="">Unreported</option>
              {reportOptions[field].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Reported mistake
          <select
            aria-label="Reported mistake"
            value={work.mistake}
            onChange={(e) =>
              update({
                ...work,
                mistake: e.target.value as WorkReport["mistake"],
              })
            }
          >
            <option value="">None reported</option>
            {Object.entries(mistakeCategories).map(([k, [name]]) => (
              <option value={k} key={k}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Private file name or commit ID (optional)
        <input
          maxLength={150}
          value={work.ref}
          onChange={(e) => update({ ...work, ref: e.target.value })}
        />
      </label>
      <small>
        Use letters, numbers, spaces, dots, dashes or underscores. Leave out
        URLs, source code and credentials.
      </small>
      {(links.length > 0 || stale) && (
        <label>
          Project Studio reference (optional)
          <select
            aria-label="Project Studio reference"
            value={work.citation?.version ?? ""}
            onChange={(e) =>
              update({
                ...work,
                citation:
                  links.find((l) => l.citation.version === e.target.value)
                    ?.citation ?? null,
              })
            }
          >
            <option value="">No project reference</option>
            {stale && (
              <option disabled value={work.citation!.version}>
                Source changed · select again or remove
              </option>
            )}
            {links.map((l) => (
              <option key={l.citation.version} value={l.citation.version}>
                {l.title}
              </option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}
export function WorkSummary({ v, w }: { v?: View; w: WorkReport }) {
  const l = w.citation;
  const p = l && v?.studios?.[l.project];
  const source = p && l ? resolveLink(p, l) : null;
  const active = l && v?.items.some((i) => i.id === l.project && !i.archived);
  return (
    <div>
      <p>
        Self-report ·{" "}
        {[
          w.outcome,
          w.implementation,
          w.edgeCases,
          w.mistake && mistakeCategories[w.mistake][0],
        ]
          .filter(Boolean)
          .join(" · ")}{" "}
        · code unverified
      </p>
      {w.ref && <p>Private reference · {w.ref}</p>}
      {l && (
        <p>
          Project artifact ·{" "}
          {v
            ? !active
              ? "Archived"
              : (source?.state ?? "Unavailable")
            : "Draft"}{" "}
          · version {l.version}
          {active && source && source.state !== "Removed" && (
            <>
              {" "}
              ·{" "}
              <a href={projectRoute(l.project, l.stage)}>
                {source.version?.value.title} · inspect milestone
              </a>
            </>
          )}
        </p>
      )}
      {!w.ref && !l && <small>No supporting artifact supplied</small>}
    </div>
  );
}
