import {sqlTeaching} from "./sqlTeaching";
import { TopicGuide } from "../TopicGuide";
import { referenceClick, inCourse } from "../continuation";
import { Compare } from "../studio/Compare";
import { productionFor, studioFor } from "../../api/theory/javaPilot";
import { TraceLab } from "../studio/TraceLab";
import { Transfer } from "../java/pilot/Transfer";
import "../java/pilot/pilot.css";

import { CasePreview } from "../CasePreview";
import { useLessonMode } from "../useLessonMode";
import { useConceptVisit } from "../conceptVisits";
import { useEffect, useRef } from "react";
import { QuickSheet } from "../film/QuickSheet";
import { StoryDiagram } from "../film/StoryDiagram";
import { databaseConcepts, databaseGroups, databaseLabs, isolationTopic } from "./content";
import {
  DatabaseExperiment,
  DatabaseFilm,
  labHeadings,
} from "./Labs";
import "./database.css";

type Subject = "db" | "hibernate";
type Mode =
  | "trace"
  | "transfer"
  | "overview"
  | "watch"
  | "explore"
  | "quick"
  | "interview";

const related: Record<string, readonly [string, string]> = {
  "db:conditional-update": [
    "Watch The Last Ticket",
    "#theory/last-ticket/watch",
  ],
  "db:b-tree": ["Watch Finding One in a Million", "#theory/indexes/watch"],
  "db:pages": ["Compare the index and scan", "#theory/indexes"],
  "db:index-range": ["Run the linked-leaf experiment", "#theory/indexes"],
  "db:isolation": [
    "Open the PostgreSQL visibility lab",
    "#theory/isolation/watch",
  ],
  "db:mvcc": ["Open the PostgreSQL visibility lab", "#theory/isolation/watch"],
  "hibernate:entities": [
    "Revisit Java object identity",
    "#theory/java/oop:object-contracts",
  ],
  "hibernate:context": [
    "Revisit Java reference semantics",
    "#theory/java/java:reference-copy",
  ],
  "hibernate:associations": [
    "Revisit Java composition",
    "#theory/java/oop:composition",
  ],
  "hibernate:transactions": [
    "Compare PostgreSQL snapshots",
    "#theory/isolation/watch",
  ],
};
const subjectName = { db: "DBMS and SQL", hibernate: "Hibernate and ORM" };
export default function DatabasePath({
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
  const rows = databaseConcepts.filter((concept) =>
    concept.id.startsWith(subject + ":"),
  );
  const index = Math.max(
    0,
    rows.findIndex((concept) => concept.id === id),
  );
  const concept = rows[index];
  const teaching=sqlTeaching[concept.id];
  const production=productionFor(concept.id);
  const studio = studioFor(concept.id);
  useConceptVisit(concept.id, concept.name);
  const lab = databaseLabs[concept.id];
  const isolation = concept.id === isolationTopic;
  const episode = related[concept.id];
  const [mode, setMode] = useLessonMode<Mode>(
    lab ? "watch" : "overview",
    !!studio, concept.id, concept.name);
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
    ...(production?([["transfer","Try unseen case"]] as const):[]),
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
      className="java-study-path database-path"
      aria-label={subjectName[subject] + " visual path"}
    >
      {!inCourse() && <>
      <nav className="java-study-nav" aria-label="Database study navigation">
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
            {databaseGroups.map((group) => {
              const options = group.concepts.filter(({ id }) =>
                id.startsWith(subject + ":"),
              );
              return (
                options.length > 0 && (
                  <optgroup key={group.name} label={group.name}>
                    {options.map(({ id, name }) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </optgroup>
                )
              );
            })}
          </select>
        </label>
        <span>
          {index + 1} of {rows.length} · {subjectName[subject]}
        </span>
      </nav>
      <h1 ref={heading} tabIndex={-1}>
        {lab ? labHeadings[lab] : concept.name}
      </h1>
      <TopicGuide id={concept.id} />
      </>}
      {mode === "trace" ||
      mode === "transfer" ||
      mode === "interview" ||
      mode === "quick" ||
      mode === "watch" ||
      mode === "explore" ? null : (
        <CasePreview key={concept.id} id={concept.id} />
      )}
      {!inCourse() && <nav className="film-modes" aria-label="Concept modes">
        {modes.map(([value, name]) => (
          <button
            key={value}
            aria-current={mode === value ? "page" : undefined}
            onClick={() => setMode(value)}
          >
            {name}
          </button>
        ))}
        {isolation && <a href="#theory/isolation/watch">Watch &amp; Learn</a>}
        {isolation && <a href="#theory/isolation">Explore &amp; Experiment</a>}
      </nav>}
      {mode === "overview" && (
        <article className="java-study-overview">
          <StoryDiagram diagram={concept.diagram} />
          <p>{concept.lesson}</p>
          {teaching && <>
            <p lang="hi-Latn">{teaching[0].bridge}</p>
            {teaching.map((c,i)=><details key={c.title}>
              <summary>{c.title}</summary>
              {i>0 && <p lang="hi-Latn">{c.bridge}</p>}
              <p>{c.why}</p>
              <a href={"#learn/topic/"+concept.id+"/"+c.step+(location.hash.endsWith("/reference")?"/reference":"")}>{subject==="hibernate"?"Practice Hibernate":"Write PostgreSQL"} →</a>
            </details>)}
          </>}
          {episode && (
            <a className="secondary-btn" onClick={referenceClick} href={episode[1]}>
              {episode[0]}
            </a>
          )}
          <details>
            <summary>Common misconception</summary>
            <p>{concept.pitfall}</p>
          </details>
        </article>
      )}
      {mode === "watch" && lab && (
        <DatabaseFilm lab={lab} onExplore={() => setMode("explore")} />
      )}
      {mode === "explore" && lab && <DatabaseExperiment lab={lab} />}
      {(mode === "overview" || mode === "quick" || mode === "explore") && (
        <Compare key={concept.id} id={concept.id} />
      )}
      {studio && mode === "trace" && (
        <TraceLab
          key={studio}
          edition={studio}
          open={() => setMode("transfer")}
        />
      )}
      {production && mode==="transfer" && <Transfer edition={production} explore={()=>setMode("overview")}/>}
      {studio && mode === "transfer" && (
        <Transfer
          key={studio}
          edition={studio}
          explore={() => setMode("trace")}
        />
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
          <p>{concept.interview}</p>
          {teaching?.map(c=><details key={c.title}>
            <summary>Follow-up · {c.title}</summary>
            <p>{c.fault}</p>
            <details><summary>Compare an English answer</summary><p>{c.repair}</p><p>{c.why}</p></details>
          </details>)}
          <p>
            Try a spoken answer before opening the ungraded self-review guide.
          </p>
          <details>
            <summary>Open self-review guide</summary>
            <p>{concept.lesson}</p>
            <p>{concept.pitfall}</p>
          </details>
          {(concept.id === "db:isolation" || concept.id === "db:mvcc") && (
            <a
              className="secondary-btn"
              href="#theory/recall/isolation/transfer"
            >
              Open protected isolation transfer
            </a>
          )}
        </article>
      )}
      <details className="java-study-references" onClick={referenceClick}>
        <summary>Prerequisites and sources</summary>
        {concept.prerequisites.length > 0 && (
          <ul>
            {concept.prerequisites.map((ref) => {
              const prefix = ref.split(":")[0];
              const target = databaseConcepts.find((item) => item.id === ref);
              return (
                <li key={ref}>
                  <a
                    href={
                      "#theory/" +
                      (prefix === "oop" ? "java" : prefix) +
                      "/" +
                      ref
                    }
                  >
                    {target?.name ?? ref.split(":")[1].replaceAll("-", " ")}
                  </a>
                </li>
              );
            })}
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
      {!inCourse() && <nav
        className="java-study-nav java-study-next"
        aria-label="Concept sequence"
      >
        <a href={subject === "db" ? "#theory/hibernate" : "#theory/db"}>
          {subject === "db" ? "Continue to Hibernate" : "Revisit DBMS and SQL"}
        </a>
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
