import { useEffect, useRef, useState } from "react";
import data from "./curriculum-index.json";
import { conceptRoute, learningPaths } from "./curriculumRoutes";
import { readConceptVisits } from "./conceptVisits";
import "./curriculum.css";

const concepts = data.flatMap(({ title: subject, area, concepts: entries }) =>
  entries.map((item) => ({ ...item, subject, area })));
const byId = new Map(concepts.map((concept) => [concept.id, concept]));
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
  const latest = visits && byId.get(visits.recent);
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = concepts.filter((item) => (!labsOnly||item.interactive) && (subject === "all" || item.area === subject) &&
    tokens.every((token) => [item.name,item.title,item.subject,item.id].join(" ").toLowerCase().includes(token)));
  return <section className="curriculum-browser" aria-label="Theory curriculum">
    <a href="#theory">Back to Theory Studio</a>
    <h1 ref={heading} tabIndex={-1}>Theory curriculum</h1>
    <p>{concepts.length} available objectives across {data.length} subjects. Each has a visual explanation, Quick Revision and interview practice.</p>
    {latest && <section className="curriculum-resume" aria-label="Continue your last concept">
      <h2>Continue Learning</h2>
      <a href={conceptRoute(latest.id)} aria-label={"Continue " + latest.title}>{latest.title}</a>
      <small>Last opened in this browser</small>
    </section>}
    <section aria-labelledby="curriculum-journeys">
      <h2 id="curriculum-journeys">Learning paths</h2>
      <div className="curriculum-journeys">
        {learningPaths.map((path) => <details key={path.name}>
          <summary>{path.name}</summary>
          <p>{path.description} {path.lessons.filter((id) => opened.has(id)).length} of {path.lessons.length} milestones opened on this browser.</p>
          <ol>{path.lessons.map((id) => {
            const concept = byId.get(id)!;
            return <li key={id}><a href={conceptRoute(id)}>{concept.title}</a> <span>· {concept.subject}</span></li>;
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
      <p role="status">{matches.length} {matches.length === 1 ? "objective" : "objectives"} found{matches.length > limit && " · Showing " + limit}</p>
      <ul className="curriculum-results">
        {matches.slice(0,limit).map((item) => <li key={item.id}>
          <div><a href={conceptRoute(item.id)}>{item.title}</a><small>{item.subject}</small></div>
          <span>{item.interactive?"Watch · Experiment · ":""}<a href={conceptRoute(item.id)+"/quick"}>Quick Revision</a> · <a href={conceptRoute(item.id)+"/interview"}>Interview practice</a></span>
        </li>)}
      </ul>
      {matches.length > limit && <button className="secondary-btn" onClick={() => setLimit((value) => value + pageSize)}>Show more objectives</button>}
    </section>
  </section>;
}
