import { TopicGuide } from "./TopicGuide";
import { referenceClick, inCourse } from "./continuation";
import { studioFor } from "../api/theory/javaPilot";
import { TraceLab } from "./studio/TraceLab";
import { Transfer } from "./java/pilot/Transfer";
import "./java/pilot/pilot.css";
import {CasePreview} from "./CasePreview";
import {useLessonMode} from "./useLessonMode";
import { useConceptVisit } from "./conceptVisits";
import { useEffect, useRef, type ReactNode } from "react";
import { QuickSheet } from "./film/QuickSheet";
import { StoryDiagram, type Diagram } from "./film/StoryDiagram";
import "./java/java-study.css";

type Concept<Lab extends string> = {
  id: string; title: string; diagram: Diagram; explanation: string; example: string; tradeoff: string;
  mistake: string; interview: string; prerequisites: readonly string[];
  sources: readonly (readonly [string, string])[]; lab?: Lab;
};

type Mode = "trace" | "transfer" | "overview" | "watch" | "explore" | "quick" | "interview";
export default function VisualConceptPath<Lab extends string>({
  title, className, groups, id, choose, back, reference, supplementary, related, assessment,
  film, experiment,
}: {
  title: string; className: string; groups: readonly {title: string; concepts: readonly Concept<Lab>[]}[];
  id: string; choose: (id: string) => void; back: () => void; reference: (id: string) => ReactNode;
  supplementary?: (id: string) => ReactNode; related: (id: string | undefined) => ReactNode; assessment?: string;
  film?: (lab: Lab, title: string, explore: () => void) => ReactNode;
  experiment?: (lab: Lab) => ReactNode;
}) {
  const concepts = groups.flatMap((group) => group.concepts);
  const index = Math.max(0, concepts.findIndex((item) => item.id === id));
  const item = concepts[index];
  useConceptVisit(item.id, item.title);
  const previous = concepts[index - 1];
  const next = concepts[index + 1];
  const studio = studioFor(item.id);
  const [mode, setMode] = useLessonMode<Mode>(item.lab ? "watch" : "overview", !!studio, item.id, item.title);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [item.id]);
  const modes: readonly (readonly [Mode,string])[] = [
    ["overview","Visual overview"],
    ...(item.lab ? [["watch","Watch & Learn"],["explore","Explore & Experiment"]] as const : []),
    ...(studio ? [["trace","Trace lab"],["transfer","Try unseen case"]] as const : []),
    ["quick","Quick Revision"],["interview","Interview Mode"],
  ];
  return <section className={"java-study-path " + className} aria-label={title + " visual path"}>
    {!inCourse() && <>
      <nav className="java-study-nav" aria-label="Study navigation">
      <button className="secondary-btn" onClick={back}>All episodes</button>
      <label>Concept
        <select aria-label="Concept" value={item.id} onChange={(event) => choose(event.target.value)}>
          {groups.map((group) => <optgroup key={group.title} label={group.title}>
            {group.concepts.map((concept) => <option key={concept.id} value={concept.id}>{concept.title}</option>)}
          </optgroup>)}
        </select>
      </label>
      <span>{index + 1} of {concepts.length} · {title}</span>
    </nav>
    <h1 ref={heading} tabIndex={-1}>{item.title}</h1>
      <TopicGuide id={item.id} />
      </>}
      {mode!=="overview"?null:<CasePreview key={item.id} id={item.id}/>}
    {!inCourse() && <nav className="film-modes" aria-label="Concept modes">
      {modes.map(([value, label]) => <button key={value} aria-current={mode === value ? "page" : undefined}
        onClick={() => setMode(value)}>{label}</button>)}
    </nav>}
    {studio && mode === "trace" && <TraceLab key={studio} edition={studio} open={() => setMode("transfer")} />}
      {studio && mode === "transfer" && <Transfer key={studio} edition={studio} explore={() => setMode("trace")} />}
      {mode === "overview" && <article className="java-study-overview">
      <StoryDiagram diagram={item.diagram} />
      <p>{item.explanation}</p>
      {supplementary?.(item.id)}
      <div className="design-distinction">
        <section><h2>Engineering example</h2><p>{item.example}</p></section>
        <section><h2>Trade-off</h2><p>{item.tradeoff}</p></section>
      </div>
      <details><summary>Common mistake</summary><p>{item.mistake}</p></details>
    </article>}
    {mode === "watch" && item.lab && film?.(item.lab, item.title, () => setMode("explore"))}
    {mode === "explore" && item.lab && experiment?.(item.lab)}
    {mode === "quick" && <QuickSheet title="At a glance" visual={<StoryDiagram diagram={item.diagram} />}
      distinctions={[["Explain it",item.explanation],["Choose the trade-off",item.tradeoff],["Avoid the mistake",item.mistake]]} />}
    {mode === "interview" && <article className="java-study-overview">
      <h2>Explain the design in English</h2><p>{item.interview}</p>
      <p>Start with the relevant requirement. Sketch your decision, then explain what happens when an assumption changes. This practice is ungraded.</p>
      <details><summary>Open self-review guide</summary><p>{item.tradeoff}</p><p>{item.mistake}</p></details>
      <nav className="design-assess" aria-label="Independent practice">
        {assessment && <>
          <a href={`#theory/recall/${assessment}/interview`}>Open protected interview</a>
          <a href={`#theory/recall/${assessment}/transfer`}>Try the independent transfer</a>
        </>}
        {!assessment && studio && <button onClick={() => setMode("transfer")}>Open independent check</button>}
      </nav>
    </article>}
    <details className="java-study-references" onClick={referenceClick}>
      <summary>Prerequisites and sources</summary>
      {item.prerequisites.length > 0 && <ul>{item.prerequisites.map((prerequisite) =>
        <li key={prerequisite}>{reference(prerequisite)}</li>)}</ul>}
      <ul>{item.sources.map(([label, url]) => <li key={url}><a href={url}>{label}</a></li>)}</ul>
    </details>
    <div onClick={referenceClick}>{related(item.id) ?? related(item.prerequisites.at(-1) ?? next?.id ?? previous?.id)}</div>
    {!inCourse() && <nav className="java-study-nav java-study-next" aria-label="Concept sequence">
      {previous && <button className="secondary-btn" onClick={() => choose(previous.id)}>Previous concept</button>}
      {next && <button className="primary-btn" onClick={() => choose(next.id)}>Next concept</button>}
    </nav>}
  </section>;
}
