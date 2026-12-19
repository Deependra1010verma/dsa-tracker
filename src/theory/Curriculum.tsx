import { journey } from "../api/learning/catalog";
import { continuation } from "./continuation";
import { SubjectGuide } from "./TopicGuide";
import { useEffect, useRef, useState } from "react";
import data from "./curriculum-index.json";
import { conceptRoute, learningPaths } from "./curriculumRoutes";
import { readConceptVisits } from "./conceptVisits";
import "./curriculum.css";

const entries = data.flatMap(({ title: subject, area, concepts: entries }) =>
  entries.map((item) => ({ ...item, subject, area })));
const byId = new Map(entries.map((concept) => [concept.id, concept]));
const concepts = Array.from(journey.topics.keys(), id => byId.get(id)!);
const pageSize = 20;

export default function Curriculum() {
  const [subject, setSubject] = useState("all");
  const [labsOnly,labs]=useState(false);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(pageSize);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const [visits] = useState(readConceptVisits);
  const opened = new Set(visits?.opened ?? []);
  const recent = visits && byId.get(visits.recent);
  const latest = continuation() ?? (recent && { hash: conceptRoute(recent.id), title: recent.title });
  const selected = journey.subjects.find(s => s.id === subject);
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = concepts.filter((item) => (!labsOnly||item.interactive) && (subject === "all" || item.area === subject) &&
    tokens.every((token) => [item.name,item.title,item.subject,item.id,item.id === "java:equality" ? "hash keys" : ""].join(" ").toLowerCase().includes(token)));
  return <section className="curriculum-browser" aria-label="Theory curriculum">
    <a href="#theory">Back to Theory Studio</a>
    <h1 ref={heading} tabIndex={-1}>Theory curriculum</h1>
    <p>{concepts.length} available objectives across {data.length} subjects. Each has a visual explanation, Quick Revision and interview practice.</p>
    {latest && <section className="curriculum-resume" aria-label="Continue your last concept">
      <h2>Continue Learning</h2>
      <a href={latest.hash} aria-label={"Continue " + latest.title}>{latest.title}</a>
      <small>Position on this device</small>
    </section>}
    {!latest && <p><a href={conceptRoute(journey.subjects[0].entry)}>Start with Core Java</a> · Build the foundations for backend development.</p>}
    <section aria-labelledby="curriculum-journeys">
      <h2 id="curriculum-journeys">Learning paths</h2>
      <div className="curriculum-journeys">
        {learningPaths.map((path) => <details key={path.name}>
          <summary>{path.name}</summary>
          <p>{path.description} {path.lessons.filter((id) => opened.has(id)).length} of {path.lessons.length} milestones opened on this browser.</p>
          <ol>{journey.path(path.lessons).map((id) => {
            const concept = byId.get(id)!;
            return <li key={id}><a href={conceptRoute(id)}>{concept.title}</a> <span>· {concept.subject}{(path.lessons as readonly string[]).includes(id) ? "" : " · Suggested foundation"}</span></li>;
          })}</ol>
        </details>)}
      </div>
    </section>
    <section aria-labelledby="curriculum-search">
      <h2 id="curriculum-search">Find a concept</h2>
      <div className="curriculum-controls">
        <label>Search subjects and concepts
          <input type="search" value={query} placeholder="e.g. Kubernetes, transactions, Java" onChange={(event) => {setQuery(event.target.value);setLimit(pageSize);}} />
        </label>
        <label><input type="checkbox" checked={labsOnly} onChange={e=>{labs(e.target.checked);setLimit(pageSize)}}/>Watch &amp; experiment only</label>
        <label>Subject
          <select aria-label="Curriculum subject" value={subject} onChange={(event) => {setSubject(event.target.value);setLimit(pageSize);}}>
            <option value="all">All subjects · {concepts.length}</option>
            {data.map(({area,title,concepts: entries}) => <option key={area} value={area}>{title} · {entries.length}</option>)}
          </select>
        </label>
      </div>
      {selected && <SubjectGuide key={subject} subject={selected} />}
      <p role="status">{matches.length} {matches.length === 1 ? "objective" : "objectives"} found{matches.length > limit && " · Showing " + limit}</p>
      <ul className="curriculum-results">
        {matches.slice(0,limit).map((item) => <li key={item.id}>
          <div><a href={conceptRoute(item.id)}>{item.title}</a><small>{item.subject}</small></div>
          <span>{item.interactive?"Watch · Experiment · ":""}{journey.topics.get(item.id)?.edition.startsWith("flow.") && <><a href={conceptRoute(item.id)+"/trace"}>Trace lab</a> · </>}<a href={conceptRoute(item.id)+"/quick"}>Quick Revision</a> · <a href={conceptRoute(item.id)+"/interview"}>Interview practice</a></span>
        </li>)}
      </ul>
      {matches.length > limit && <button className="secondary-btn" onClick={() => setLimit((value) => value + pageSize)}>Show more objectives</button>}
    </section>
  </section>;
}
