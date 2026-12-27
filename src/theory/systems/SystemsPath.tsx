import SystemsFoundations from "./SystemsFoundations";
import {hinglish} from "./hinglish";
import { TopicGuide } from "../TopicGuide";
import { referenceClick, inCourse } from "../continuation";
import { studioFor } from "../../api/theory/javaPilot";
import { TraceLab } from "../studio/TraceLab";
import { Transfer } from "../java/pilot/Transfer";
import "../java/pilot/pilot.css";
import { CasePreview } from "../CasePreview";
import { useLessonMode } from "../useLessonMode";
import { conceptRoute } from "../curriculumRoutes";
import { useConceptVisit } from "../conceptVisits";
import { useEffect, useRef } from "react";
import { QuickSheet } from "../film/QuickSheet";
import { StoryDiagram } from "../film/StoryDiagram";
import { systemsConcepts, systemsGroups } from "./content";
import { SystemsExperiment, SystemsFilm } from "./Labs";
import { subnet, tcpAck } from "./models";
import "./systems.css";

type Mode =
  | "trace"
  | "transfer"
  | "overview"
  | "watch"
  | "explore"
  | "quick"
  | "interview";
type Subject = "os" | "net";
const titles = { os: "Operating Systems", net: "Computer Networks" };
const related: Record<string, readonly (readonly [string, string])[]> = {
  "os:threads": [
    [
      "Compare Java threads and synchronization",
      "#theory/java/java:memory-model",
    ],
  ],
  "os:scheduling": [
    ["Compare Java executor ownership", "#theory/java/java:executors"],
  ],
  "os:vm": [["Trace JVM object lifetime", "#theory/jvm/watch"]],
  "os:sync": [
    ["Try the Java counter experiment", "#theory/java/java:atomicity"],
  ],
  "os:deadlock": [["Compare database lock ordering", "#theory/db/db:locks"]],
  "net:url": [["Watch The Journey of a Click", "#theory/journey/watch"]],
  "net:dns": [["Inspect the cold resolver trace", "#theory/journey"]],
  "net:dns-cache": [
    ["Compare cold, cached and missing names", "#theory/journey"],
  ],
  "net:tcp": [["Inspect the transport stages in Journey", "#theory/journey"]],
  "net:tls": [["Inspect the TLS stage in Journey", "#theory/journey"]],
  "net:http": [["Watch the HTTP handoff in Journey", "#theory/journey/watch"]],
  "net:net-interview": [
    ["Open The Journey of a Click", "#theory/journey/watch"],
  ],
};

export default function SystemsPath({
  id,
  subject,
  choose,
  back,
}: {
  id: string;
  subject: Subject;
  choose: (subject: Subject, id: string) => void;
  back: () => void;
}) {
  const rows = systemsConcepts.filter(({ id }) => id.startsWith(subject + ":"));
  const index = Math.max(
    0,
    rows.findIndex((item) => item.id === id),
  );
  const concept = rows[index];
  useConceptVisit(concept.id, concept.title);
  const { lab } = concept;
  const studio = studioFor(concept.id);
  const [mode, setMode] = useLessonMode<Mode>(
    lab ? "watch" : "overview",
    !!studio, concept.id, concept.title);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [concept.id]);
  const modes: readonly (readonly [Mode, string])[] = [
    ["overview", "Visual overview"],
    ...(lab
      ? ([
          ["watch", "Watch & Learn"],
          ["explore", "Explore & Experiment"],
        ] as const)
      : []),
    ...(studio
      ? ([
          ["trace", "Trace lab"],
          ["transfer", "Try unseen case"],
        ] as const)
      : []),
    ["quick", "Quick Revision"],
    ["interview", "Interview Mode"],
  ];
  return (
    <section
      className="java-study-path systems-path"
      aria-label={titles[subject] + " visual path"}
    >
      {!inCourse() && <>
      <nav className="java-study-nav" aria-label="Study path navigation">
        <button className="secondary-btn" onClick={back}>
          All episodes
        </button>
        <label>
          Concept
          <select
            aria-label="Concept"
            value={concept.id}
            onChange={(event) => choose(subject, event.target.value)}
          >
            {systemsGroups.map((group) => {
              const items = group.concepts.filter(({ id }) =>
                id.startsWith(subject + ":"),
              );
              return (
                items.length > 0 && (
                  <optgroup key={group.title} label={group.title}>
                    {items.map(({ id, title }) => (
                      <option value={id} key={id}>
                        {title}
                      </option>
                    ))}
                  </optgroup>
                )
              );
            })}
          </select>
        </label>
        <span>
          {index + 1} of {rows.length} · {titles[subject]}
        </span>
      </nav>
      <h1 ref={heading} tabIndex={-1}>
        {concept.title}
      </h1>
      <TopicGuide id={concept.id} />
      </>}
      {mode !== "overview" ? null : (
        <CasePreview key={concept.id} id={concept.id} />
      )}
      {!inCourse() && <nav className="film-modes" aria-label="Concept modes">
        {modes.map(([key, name]) => (
          <button
            key={key}
            aria-current={mode === key ? "page" : undefined}
            onClick={() => setMode(key)}
          >
            {name}
          </button>
        ))}
      </nav>}
      {studio && mode === "trace" && (
        <TraceLab
          key={studio}
          edition={studio}
          open={() => setMode("transfer")}
        />
      )}
      {studio && mode === "transfer" && (
        <Transfer
          key={studio}
          edition={studio}
          explore={() => setMode("trace")}
        />
      )}
      {mode === "overview" && (
        <article className="java-study-overview">
          <StoryDiagram diagram={concept.diagram} />
          <p>{concept.lesson}</p>
          <SystemsFoundations topic={concept.id}/>
          <details><summary>Hinglish explanation</summary><p lang="hi-Latn">{hinglish[concept.id]}</p></details>
          <details>
            <summary>Common misconception</summary>
            <p>{concept.pitfall}</p>
          </details>
          {concept.id === "net:cidr" && (
            <details>
              <summary>Check the /26 example</summary>
              <p>
                For 192.0.2.70/26, the interval is{" "}
                {subnet("192.0.2.70", 26).network} to{" "}
                {subnet("192.0.2.70", 26).last}.
              </p>
            </details>
          )}
          {concept.id === "net:tcp-loss" && (
            <details>
              <summary>Trace the acknowledgment</summary>
              <p>
                SYN at 1000 → ACK {tcpAck(1000, 0, "syn")}. Send 300 contiguous
                bytes starting at 1001 → ACK {tcpAck(1001, 300, "plain")}. A FIN
                at that next sequence → ACK {tcpAck(1301, 0, "fin")}.
              </p>
            </details>
          )}
        </article>
      )}
      {mode === "watch" && lab && (
        <SystemsFilm
          lab={lab}
          title={concept.title}
          explore={() => setMode("explore")}
        />
      )}
      {mode === "explore" && lab && (
        <div className="systems-experiment">
          <SystemsExperiment lab={lab} />
        </div>
      )}
      {mode === "quick" && (
        <QuickSheet
          title="At a glance"
          visual={<StoryDiagram diagram={concept.diagram} />}
          distinctions={[
            ["Explain the principle", concept.lesson],
            ["Avoid the misconception", concept.pitfall],
          ]}
        />
      )}
      {mode === "interview" && (
        <article className="java-study-overview">
          <h2>Explain it in English</h2>
          <p>{concept.prompt}</p>
          <p>
            Recall the reasoning before opening the ungraded self-review guide.
          </p>
          <details>
            <summary>Open self-review guide</summary>
            <p>{concept.lesson}</p>
          <details><summary>Hinglish explanation</summary><p lang="hi-Latn">{hinglish[concept.id]}</p></details>
            <p>{concept.pitfall}</p>
          </details>
          {subject === "net" && (
            <div className="systems-related">
              <a className="secondary-btn" href="#theory/recall/interview">
                Practice the existing Journey interview
              </a>
              <a className="secondary-btn" href="#theory/recall/transfer">
                Open protected network transfer
              </a>
            </div>
          )}
          {concept.id === "os:deadlock" && (
            <div className="systems-related">
              <a className="secondary-btn" href="#theory/recall/locks/transfer">
                Open protected lock-order transfer
              </a>
            </div>
          )}
        </article>
      )}
      <details className="java-study-references" onClick={referenceClick}>
        <summary>Prerequisites and sources</summary>
        {concept.prerequisites.length > 0 && (
          <ul>
            {concept.prerequisites.map((key) => (
              <li key={key}>
                <a href={conceptRoute(key)}>
                  {rows.find(({ id }) => id === key)?.title ?? key}
                </a>
              </li>
            ))}
          </ul>
        )}
        <ul>
          {concept.sources.map(([label, url]) => (
            <li key={url}>
              <a href={url}>{label}</a>
            </li>
          ))}
        </ul>
      </details>
      {related[concept.id] && (
        <nav onClick={referenceClick} className="systems-related" aria-label="Related lessons">
          {related[concept.id].map(([label, url]) => (
            <a className="secondary-btn" key={url} href={url}>
              {label}
            </a>
          ))}
        </nav>
      )}
      {!inCourse() && <nav
        className="java-study-nav java-study-next"
        aria-label="Concept sequence"
      >
        {index > 0 && (
          <button
            className="secondary-btn"
            onClick={() => choose(subject, rows[index - 1].id)}
          >
            Previous concept
          </button>
        )}
        {index < rows.length - 1 && (
          <button
            className="primary-btn"
            onClick={() => choose(subject, rows[index + 1].id)}
          >
            Next concept
          </button>
        )}
      </nav>}
    </section>
  );
}
