import {investigations} from "./investigations";
import {work} from "../../api/learning/javaWork";
import { TopicGuide } from "../TopicGuide";
import { lessonRoute, referenceClick, inCourse } from "../continuation";
import { Compare } from "../studio/Compare";
import { productionFor,studioFor } from "../../api/theory/javaPilot";
import { TraceLab } from "../studio/TraceLab";

import { pilotFor, pilotRoutes } from "../../api/theory/javaPilot";
import { stories } from "./pilot/stories";
import { Plate } from "./pilot/Plates";
import { Lab } from "./pilot/Lab";
import { Transfer } from "./pilot/Transfer";
import { CasePreview } from "../CasePreview";
import { useLessonMode } from "../useLessonMode";
import { useConceptVisit } from "../conceptVisits";
import { useEffect, useRef } from "react";
import type { LearningReference } from "../../api/learning/identity";
import { StandardLessonTrace } from "../../components/StandardLessonTrace";
import { QuickSheet } from "../film/QuickSheet";
import { StoryDiagram } from "../film/StoryDiagram";
import WatchFilm from "../film/WatchFilm";
import { conceptExamples, focusFixtures, focusLessons } from "./focusContent";
import { javaConcepts, javaPath, javaPrerequisites } from "./pathContent";
import "./java-study.css";

type Mode =
  "trace" | "transfer" | "visual" | "watch" | "explore" | "quick" | "interview";

export default function JavaStudyPath({
  id,
  choose,
  back,
  onStudy,
  onInterview,
}: {
  id: string;
  choose: (id: string) => void;
  back: () => void;
  onStudy: (ref: LearningReference, section: "Learn" | "Practice") => void;
  onInterview: (ref: LearningReference) => void;
}) {
  const found = javaConcepts.findIndex((concept) => concept.id === id);
  const index = Math.max(0, found);
  const concept = javaConcepts[index];
  const investigation=investigations[concept.id];
  const projects=work.filter(w=>w.topic===concept.id);
  const project=projects[0];
  const reading:Record<string,[string,string]>={
    "java:collections":["java-internals@1","Internals and performance"],
    "java:collectors":["java-custom-collectors@1","Custom collectors"],
    "java:streams":["java-parallel@1","Parallel reductions"],
    "java:atomicity":["java-concurrent-collections@1","Concurrent collections"],
  };
  const extension=reading[concept.id];
  const production=productionFor(concept.id);
  const studio = studioFor(concept.id);
  useConceptVisit(concept.id, concept.title);
  const example = conceptExamples[concept.id];
  const focus = concept.focus ? focusLessons[concept.focus] : undefined;
  const pilot = pilotFor(concept.id);
  const story = pilot && stories[pilot];
  const modes: readonly (readonly [Mode, string])[] = [
    ["visual", "Visual overview"],
    ...(focus || pilot
      ? ([
          ["watch", "Watch & Learn"],
          ["explore", "Explore & Experiment"],
        ] as const)
      : []),
    ...(pilot || production ? ([["transfer", "Try unseen case"]] as const) : []),
    ...(studio
      ? ([
          ["trace", "Trace lab"],
          ["transfer", "Try unseen case"],
        ] as const)
      : []),
    ["quick", "Quick Revision"],
    ["interview", "Interview Mode"],
  ];
  const [mode, setMode] = useLessonMode<Mode>(
    focus || pilot ? "watch" : "visual",
    !!studio, concept.id, concept.title);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "nearest" });
  }, [concept.id]);

  function select(offset: number) {
    const entry = javaConcepts[index + offset];
    if (entry) choose(entry.id);
  }

  const prerequisites = javaPrerequisites.get(concept.id) ?? [];
  return (
    <section
      className="java-study-path"
      aria-label="Core Java and OOPs visual path"
    >
      {!inCourse() && <>
      <div className="java-study-nav">
        <button className="secondary-btn" onClick={back}>
          All episodes
        </button>
        <label>
          Concept
          <select
            aria-label="Concept"
            value={concept.id}
            onChange={(event) => choose(event.target.value)}
          >
            {javaPath.map((group) => (
              <optgroup label={group.title} key={group.title}>
                {group.concepts.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <span>
          {index + 1} of {javaConcepts.length} · Java 21
        </span>
      </div>

      <h1 ref={heading} tabIndex={-1}>
        {focus?.title ?? concept.title}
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
      {story && <p className="java-study-opening">{story.opening}</p>}
      {focus && !pilot && (!inCourse() || mode === "watch") && <p className="java-study-opening">{focus.cue}</p>}
      {!inCourse() && <nav aria-label="Concept modes" className="film-modes">
        {modes.map(([value, label]) => (
          <button
            key={value}
            aria-current={mode === value ? "page" : undefined}
            onClick={() => setMode(value)}
          >
            {label}
          </button>
        ))}
      </nav>}

      {mode === "watch" && pilot && story && (
        <WatchFilm
          title={concept.title}
          subject=""
          embedded
          hideHeading
          resumeKey={pilot}
          chapters={story.scenes}
          visual={(i, progress, still) => (
            <Plate edition={pilot} i={i} progress={progress} still={still} />
          )}
          ending={
            <button className="primary-btn" onClick={() => setMode("explore")}>
              Run the experiment
            </button>
          }
        />
      )}
      {mode === "explore" && pilot && <Lab edition={pilot} />}
      {mode==="transfer" && production && <Transfer key={production} edition={production} explore={()=>setMode("visual")} />}
      {mode === "transfer" && pilot && (
        <Transfer edition={pilot} explore={() => setMode("explore")} />
      )}
      {mode === "watch" && focus && !pilot && (
        <WatchFilm
          title={focus.title}
          subject=""
          embedded
          hideHeading
          showCode
          chapters={focus.chapters}
          visual={(chapter, progress, still) => (
            <StoryDiagram
              diagram={focus.chapters[chapter].diagram}
              progress={still ? 1 : progress}
            />
          )}
          ending={
            <button className="primary-btn" onClick={() => setMode("explore")}>
              Try a different case
            </button>
          }
        />
      )}

      {mode === "visual" && (
        <article className="java-study-overview">
          <StoryDiagram diagram={concept.visual} />
          <p>{concept.principle}</p>
          {investigation && <details>
            <summary>Reproduce the incident locally · Java 21</summary>
            <ol>{investigation.steps.map(step=><li key={step}>{step}</li>)}</ol>
            <pre className="java-investigation"><code>{investigation.code}</code></pre>
          </details>}
          {projects.map(project=><details key={project.id} className="java-work">
            <summary>Backend exercise · {project.title}</summary>
            <p lang="hi-Latn">{project.bridge}</p>
            <p>{project.brief}</p>
            {project.milestones && <ol>{project.milestones.map(step=><li key={step}>{step}</li>)}</ol>}
            <a href={"#practice?"+new URLSearchParams({topic:concept.id,from:location.hash,
              q:"implement-"+project.id,id:project.ref+"/implement-"+project.id+"/0"})}>Practice this case →</a>
          </details>)}
          <details>
            <summary>Common mistake</summary>
            <p>{concept.misconception}</p>
          </details>
          {example && (
            <details>
              <summary>Try a Java 21 prediction</summary>
              <p>{example.question}</p>
              <pre>
                <code>{example.fixture.source}</code>
              </pre>
              <details>
                <summary>Show worked result</summary>
                <p>{example.reasoning}</p>
                {example.fixture.expected.compile === "success" && (
                  <pre>{example.fixture.expected.output}</pre>
                )}
              </details>
            </details>
          )}
        </article>
      )}

      {mode === "explore" && focus && (
        <>
          <h2 className="theory-sr">Explore &amp; Experiment</h2>
          <p className="java-study-opening">
            Worked predictions stay on this screen.
          </p>
          <StandardLessonTrace
            experiment={focus.experiment}
            fixtures={focusFixtures}
          />
        </>
      )}

      {(mode === "visual" || mode === "quick" || mode === "explore") && (
        <Compare key={concept.id} id={concept.id} />
      )}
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
      {mode === "quick" && (
        <QuickSheet
          title="At a glance"
          visual={<StoryDiagram diagram={concept.visual} />}
          distinctions={[
            ["Explain the rule", concept.principle],
            ["Common mistake", concept.misconception],
          ]}
        />
      )}

      {mode === "interview" && (
        <article className="java-study-overview">
          <h2>Explain it in English</h2>
          <p>{concept.prompt}</p>
          <p>
            Try a 60-second spoken answer. Give the rule, one concrete example
            and a limitation.
          </p>
          <details>
            <summary>Open a self-review guide</summary>
            <p>{concept.principle}</p>
            <p>{concept.misconception}</p>
          </details>
          {project && <details>
            <summary>Interview follow-up · {project.title}</summary>
            <p>{project.brief}</p>
            <details><summary>Compare an English answer</summary>
              <p>{project.why}</p>
              <p>{project.change}</p>
              <a href={"#practice?"+new URLSearchParams({topic:concept.id,from:location.hash,q:"change-"+project.id,id:project.ref+"/change-"+project.id+"/0"})}>Answer the changed requirement →</a>
            </details>
          </details>}
          {!inCourse() && <div className="java-study-actions">
            <button
              className="primary-btn"
              onClick={() => onInterview(concept.reference)}
            >
              Open timed interview bank
            </button>
            <button
              className="secondary-btn"
              onClick={() => onStudy(concept.reference, "Practice")}
            >
              Open assessed practice
            </button>
          </div>}
        </article>
      )}

      {story && (
        <div className="pilot-bridge">
          {(mode === "quick" || mode === "interview") && (
            <p>
              <strong>Recall aloud · </strong>
              {story.recall}
            </p>
          )}
          <button
            className="secondary-btn"
            onClick={() => { location.hash = "#theory/java/" + pilotRoutes[story.link][1] + "/reference"; }}
          >
            {story.bridge} →
          </button>
        </div>
      )}
      <details className="java-study-references" onClick={referenceClick}>
        <summary>Written reference and sources</summary>
        <button
          className="secondary-btn"
          onClick={() => { location.hash = inCourse() && concept.id === "java:equality" ? "#learn/topic/java:equality/Learn/0/reference" : lessonRoute(concept.reference, "Learn") + "/reference"; }}
        >
          Open written lesson
        </button>
        {extension && <p><a href={"#learn/lesson/"+extension[0]+"/Learn/0/reference"}>Go deeper · {extension[1]}</a></p>}
        {prerequisites.length > 0 && (
          <p>
            Before this concept:{" "}
            {prerequisites.map((ref) => (
              <button
                className="secondary-btn"
                key={ref}
                onClick={() => { location.hash = (inCourse() ? "#learn/topic/" + ref + "/overview" : "#theory/java/" + ref) + "/reference"; }}
              >
                {javaConcepts.find(({ id }) => id === ref)?.title ?? ref}
              </button>
            ))}
          </p>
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
        {index > 0 && (
          <button className="secondary-btn" onClick={() => select(-1)}>
            Previous concept
          </button>
        )}
        {index < javaConcepts.length - 1 && (
          <button className="primary-btn" onClick={() => select(1)}>
            Next concept
          </button>
        )}
      </nav>}
    </section>
  );
}
