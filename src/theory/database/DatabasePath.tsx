import { Coding } from "../../components/code/Launch";
import DatabaseWalkthrough from "./DatabaseWalkthrough";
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
          <DatabaseWalkthrough topic={concept.id} />
          <p>{concept.lesson}</p>
          <details><summary>Concept diagram</summary><StoryDiagram diagram={concept.diagram} /></details>
          {teaching && <>
            <p lang="hi-Latn">{teaching[0].bridge}</p>
            {teaching.map((c,i)=><details key={c.title}>
              <summary>{c.title}{
                (concept.id === "db:relational" || concept.id === "db:filtering" || concept.id === "db:joins" || concept.id === "db:constraints") && i > 0
                  ? " · Later practice"
                  : ""
              }</summary>
              {i>0 && <p lang="hi-Latn">{c.bridge}</p>}
              <p>{c.why}</p>
              {i > 0 && concept.id === "db:relational" && <p>Study joins before tracing a reporting hierarchy.</p>}
              {i > 0 && concept.id === "db:filtering" && <p>Study joins before enriching the export with customer details.</p>}
              {i > 0 && concept.id === "db:joins" && <p>Study GROUP BY and COUNT before doing the order-count report.</p>}
              {i > 0 && concept.id === "db:constraints" && <p>Use this case after studying transactions and duplicate payment keys.</p>}
              <a href={"#learn/topic/"+concept.id+"/"+c.step+(location.hash.endsWith("/reference")?"/reference":"")}>{subject==="hibernate"?"Practice Hibernate":"Write PostgreSQL"} →</a>
            </details>)}
          </>}
          {concept.id === "hibernate:entities" && <details open>
            <summary>From a JDBC receipt to a managed entity</summary>
            <ol>
              <li>PostgreSQL enforces identity with the primary key <code>(tenant, ref)</code> and makes receipt plus dispatch atomic in one transaction.</li>
              <li>JDBC binds both key values and reads the cents from the result set. The service decides when to commit. <a href="#learn/topic/db:transactions/overview/reference">Try the same boundary in JDBC</a>.</li>
              <li>Jakarta Persistence defines <code>EntityManager</code>, mappings and lifecycle. Hibernate implements it and exposes <code>Session</code> for provider-specific features. Map the composite identity with <code>@EmbeddedId</code> and give the key stable equality and hashing.</li>
              <li>A repository translates between a persistence model and the application's inputs and results. A service owns the unit of work. Spring Data JPA can implement common repository queries while this ownership stays with the application.</li>
            </ol>
            <p lang="hi-Latn">SQL mein row ki pehchaan tenant aur ref se aati hai. JDBC mein columns khud map karte ho. Hibernate managed entity ke changes track karta hai, lekin business rule aur commit boundary tum decide karte ho.</p>
            <details>
              <summary>Choose an inheritance mapping</summary>
              <p>Single-table inheritance reads the hierarchy from one table and often needs nullable subtype fields. Joined inheritance preserves subtype-specific tables with extra joins. Table-per-class can require unions for polymorphic queries and complicates common foreign keys. Prefer composition when types share behavior without sharing persistence identity. Compare actual query shapes before choosing.</p>
            </details>
          </details>}
          {concept.id === "hibernate:states" && <details>
            <summary>Trace persist, merge, refresh and remove</summary>
            <p>Persist makes a new instance managed. Detach stops tracking an existing instance. Merge copies state into the managed result. Refresh overwrites pending values of a managed entity with visible database state. Remove schedules a managed entity for deletion. Verify after commit from a new context. A detached object can still contain stale values after rollback.</p>
          </details>}
          {concept.id === "hibernate:queries" && <details>
            <summary>Choose the query and result owner</summary>
            <p>JPQL names mapped entities and fields. Hibernate HQL adds provider-specific features. Criteria builds dynamic predicates using a typed expression tree. Native SQL gives direct PostgreSQL features at the cost of portability and explicit result mapping. Prefer a DTO when the consumer needs just a few values. After bulk changes, refresh or clear managed state deliberately and check version requirements separately.</p>
          </details>}
          {concept.id === "db:transactions" && <details open>
            <summary>From SQL to JDBC and Hibernate</summary>
            <p>A JDBC driver implements the wire connection. The repository borrows a Connection from a DataSource, prepares SQL, binds values and maps the ResultSet to application records. Statement is useful for fixed SQL. PreparedStatement separates values from SQL structure. Connection, statement and result set each have an owner. Use try-with-resources to close them in reverse order.</p>
            <p>New JDBC connections normally start in auto-commit. Switch it off for an operation spanning statements, commit after success and roll back on failure. For imports, addBatch groups parameter sets and executeBatch sends them together. Use an explicit transaction when the batch must be atomic. Closing a pooled connection normally returns its lease. Keep hold times short and size from measured wait and database capacity.</p>
            <p lang="hi-Latn">Repository SQL aur row mapping sambhalta hai. Service decide karti hai ki kaunse writes ek saath commit honge. Hibernate mapping ka kaam kam karta hai, transaction ki zimmedari phir bhi application ki hai.</p>
            <p>For a write failure, preserve the SQLException and SQLSTATE, roll back explicitly and return the lease. In the changed task, batch dispatch inserts and inspect committed rows after a constraint rejects a later member. The delayed task retries from a new lease and verifies the final state.</p>
            <p><a href="#learn/topic/java:resources/overview/reference">Review Java resource ownership</a></p>
            <details>
              <summary>Practice JDBC CRUD with bound values</summary>
              <p>Prepare one statement for the operation, bind tenant and reference using their schema types and consume results inside the try block. A SELECT uses <code>executeQuery()</code> with <code>while (rows.next())</code>. INSERT, UPDATE and DELETE can use <code>executeUpdate()</code>. Check the affected count before reporting success. For tenant-owned operations, include both key parts in the predicate.</p>
              <pre className="db-jdbc-example">{`SELECT cents FROM receipts WHERE tenant=? AND ref=?
INSERT INTO receipts (tenant,ref,cents) VALUES (?,?,?)
UPDATE receipts SET cents=? WHERE tenant=? AND ref=?
DELETE FROM receipts WHERE tenant=? AND ref=?`}</pre>
              <p>Deletion can fail when dispatches still refer to a receipt. Decide the intended lifecycle in the service, then enforce it with the database constraint.</p>
            </details>
            <Coding only="orm-jdbc" />
            <a href="#learn/topic/hibernate:entities/overview/reference">Continue to entity mapping →</a>
          </details>}
          {["db:wal","db:backup"].includes(concept.id) && <details>
            <summary>Read an observed restore</summary>
            <p>A disposable PostgreSQL 17 primary wrote receipt 7 and created a named restore point before deleting it. The recovery test started from an earlier offline copy, replayed the archive and promoted at that point. The primary returned zero rows after the delete. The restored instance returned receipt 7.</p>
            <p>Compare the author recovery trace with the SQL exercise, which checks report or outbox behavior. A correct report covers the query result. Physical recovery additionally needs a usable base, a continuous archive and a tested target.</p>
          </details>}
          {concept.id === "db:locks" && <details>
            <summary>Follow the observed lock wait</summary>
            <p>In the two-session workspace, session A locks one row and B locks another. B then waits for A. When A requests B’s row, PostgreSQL detects a cycle and returns SQLSTATE 40P01 to one transaction. Roll back the victim and use a consistent acquisition order on retry. A single wait edge is only contention.</p>
          </details>}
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
