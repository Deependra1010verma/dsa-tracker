import ReceiptGuide from "./ReceiptGuide";
import {springTeaching} from "../../api/learning/springTeaching";
import {sqlSteps} from "../../api/learning/sql";
import { TopicGuide } from "../TopicGuide";
import { referenceClick, inCourse } from "../continuation";
import { studioFor } from "../../api/theory/javaPilot";
import { TraceLab } from "../studio/TraceLab";
import { Transfer } from "../java/pilot/Transfer";
import "../java/pilot/pilot.css";
import {CasePreview} from "../CasePreview";
import {useLessonMode} from "../useLessonMode";
import { useConceptVisit } from "../conceptVisits";
import { useEffect, useRef } from "react";
import { QuickSheet } from "../film/QuickSheet";
import { StoryDiagram } from "../film/StoryDiagram";
import { springConcepts, springGroups } from "./content";
import { SpringExperiment, SpringFilm } from "./Labs";
import "./spring.css";

const names: Record<string, readonly [string, string]> = {
  "hibernate:transactions":["Hibernate transaction boundaries","#theory/hibernate/hibernate:transactions"],
  "hibernate:queries":["JPQL and projections","#theory/hibernate/hibernate:queries"],
  "hibernate:orm-interview":["Receipt repository","#theory/hibernate/hibernate:orm-interview"],
  "oop:classes": ["Java classes and instances", "#theory/java/oop:classes"],
  "oop:composition": [
    "Composition and delegation",
    "#theory/java/oop:composition",
  ],
  "net:http": ["HTTP semantics and cookies", "#theory/net/net:http"],
  "net:url": ["URLs and origins", "#theory/net/net:url"],
  "net:timeouts": ["Network deadlines and retries", "#theory/net/net:timeouts"],
  "db:transactions": ["Transactions and ACID", "#theory/db/db:transactions"],
  "db:pagination": ["Stable database pagination", "#theory/db/db:pagination"],
  "java:executors": ["Executor ownership", "#theory/java/java:executors"],
};
const related: Record<string, readonly [string, string]> = {
  "spring:mvc": ["Watch The Journey of a Click", "#theory/journey/watch"],
  "spring:repositories": [
    "Explore Hibernate entity state",
    "#theory/hibernate/hibernate:states",
  ],
  "spring:transactions": [
    "Compare PostgreSQL isolation",
    "#theory/isolation/watch",
  ],
  "spring:security-boundary": [
    "Review Java API contracts",
    "#theory/java/oop:interfaces",
  ],
  "spring:idempotency": [
    "Compare a conditional database write",
    "#theory/last-ticket/watch",
  ],
  "spring:resilience": [
    "Diagnose a network boundary",
    "#theory/net/net:net-interview",
  ],
};

type Mode = "trace" | "transfer" | "overview" | "watch" | "explore" | "quick" | "interview";
export default function SpringPath({
  id,
  choose,
  back,
}: {
  id: string;
  choose: (id: string) => void;
  back: () => void;
}) {
  const index = Math.max(
    0,
    springConcepts.findIndex((item) => item.id === id),
  );
  const item = springConcepts[index];
  useConceptVisit(item.id, item.title);
  const tasks=sqlSteps(item.id).filter(s=>s.mode==="write");
  const studio = studioFor(item.id);
  const [mode, setMode] = useLessonMode<Mode>(item.lab ? "watch" : "overview", !!studio, item.id, item.title);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [item.id]);
  const modes: readonly (readonly [Mode, string])[] = [
    ["overview", "Visual overview"],
    ...(item.lab
      ? ([
          ["watch", "Watch & Learn"],
          ["explore", "Explore & Experiment"],
        ] as const)
      : []),
    ...(studio ? [["trace","Trace lab"],["transfer","Try unseen case"]] as const : []),
    ["quick", "Quick Revision"],
    ["interview", "Interview Mode"],
  ];
  return (
    <section
      className="java-study-path spring-path"
      aria-label="Spring Boot and backend visual path"
    >
      {!inCourse() && <>
      <nav className="java-study-nav" aria-label="Spring study navigation">
        <button className="secondary-btn" onClick={back}>
          All episodes
        </button>
        <label>
          Concept
          <select
            aria-label="Concept"
            value={item.id}
            onChange={(event) => choose(event.target.value)}
          >
            {springGroups.map((group) => (
              <optgroup key={group.title} label={group.title}>
                {group.concepts.map((concept) => (
                  <option key={concept.id} value={concept.id}>
                    {concept.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <span>
          {index + 1} of {springConcepts.length} · Boot 3.5
        </span>
      </nav>
      <h1 ref={heading} tabIndex={-1}>
        {item.title}
      </h1>
      <TopicGuide id={item.id} />
      </>}
      {mode!=="overview"?null:<CasePreview key={item.id} id={item.id}/>}
      {!inCourse() && <nav className="film-modes" aria-label="Concept modes">
        {modes.map(([key, label]) => (
          <button
            key={key}
            aria-current={mode === key ? "page" : undefined}
            onClick={() => setMode(key)}
          >
            {label}
          </button>
        ))}
      </nav>}
      {studio && mode === "trace" && <TraceLab key={studio} edition={studio} open={() => setMode("transfer")} />}
      {studio && mode === "transfer" && <Transfer key={studio} edition={studio} explore={() => setMode("trace")} />}
      {mode === "overview" && (
        <article className="java-study-overview">
          <StoryDiagram diagram={item.diagram} />
          <p>{item.explanation}</p>
          <p lang="hi-Latn">{springTeaching[tasks[0].id].bridge}</p>
          <ReceiptGuide topic={item.id}/>
          {tasks.map((task,i)=>{
            const guide=springTeaching[task.id];
            return <details key={task.id}>
              <summary>{task.title}</summary>
              {i>0 && <p lang="hi-Latn">{guide.bridge}</p>}
              <p>{guide.why}</p>
              <a href={"#learn/topic/"+item.id+"/"+task.step+(location.hash.endsWith("/reference")?"/reference":"")}>Practice Spring →</a>
            </details>;
          })}
          <details>
            <summary>In the order service</summary>
            <p>{item.example}</p>
          </details>
          <details>
            <summary>Common mistake</summary>
            <p>{item.mistake}</p>
          </details>
        </article>
      )}
      {mode === "watch" && item.lab && (
        <SpringFilm
          title={item.title}
          lab={item.lab}
          onExplore={() => setMode("explore")}
        />
      )}
      {mode === "explore" && item.lab && (
        <section className="spring-experiment">
          <SpringExperiment lab={item.lab} />
        </section>
      )}
      {mode === "quick" && (
        <QuickSheet
          title="At a glance"
          visual={<StoryDiagram diagram={item.diagram} />}
          distinctions={[
            ["Explain the principle", item.explanation],
            ["Use it in the order service", item.example],
            ["Avoid the mistake", item.mistake],
          ]}
        />
      )}
      {mode === "interview" && (
        <article className="java-study-overview">
          <h2>Explain it in English</h2>
          <p>{item.interview}</p>
          {tasks.map(task=>{
            const guide=springTeaching[task.id];
            return <details key={task.id}><summary>Follow-up · {task.title}</summary>
              <p>{guide.fault}</p><details><summary>Compare an English answer</summary>
                <p>{guide.repair}</p><p>{guide.why}</p>
              </details></details>;
          })}
          <p>
            Give one example and describe how you would verify the outcome. The
            spoken response is ungraded.
          </p>
          <details>
            <summary>Open self-review guide</summary>
            <p>{item.explanation}</p>
            <p>{item.mistake}</p>
          </details>
          {item.lab && (
            <a href="#theory/recall/spring/transfer">
              Open protected order transfer
            </a>
          )}
        </article>
      )}
      <details className="java-study-references" onClick={referenceClick}>
        <summary>Prerequisites and sources</summary>
        {item.prerequisites.length > 0 && (
          <ul>
            {item.prerequisites.map((prereq) => {
              const [label, url] = names[prereq] ?? [
                springConcepts.find((entry) => entry.id === prereq)?.title ??
                  prereq,
                "#theory/spring/" + prereq,
              ];
              return (
                <li key={prereq}>
                  <a href={url}>{label}</a>
                </li>
              );
            })}
          </ul>
        )}
        <ul>
          {item.sources.map(([label, url]) => (
            <li key={url}>
              <a href={url}>{label}</a>
            </li>
          ))}
        </ul>
      </details>
      {related[item.id] && (
        <nav onClick={referenceClick} className="spring-related" aria-label="Related lesson">
          <a href={related[item.id][1]}>{related[item.id][0]}</a>
        </nav>
      )}
      {!inCourse() && <nav
        className="java-study-nav java-study-next"
        aria-label="Concept sequence"
      >
        {index > 0 && (
          <button
            className="secondary-btn"
            onClick={() => choose(springConcepts[index - 1].id)}
          >
            Previous concept
          </button>
        )}
        {index < springConcepts.length - 1 && (
          <button
            className="primary-btn"
            onClick={() => choose(springConcepts[index + 1].id)}
          >
            Next concept
          </button>
        )}
      </nav>}
    </section>
  );
}
