import { splitView } from "../utils/splitView";
import { usePositionChanges } from "./positionSync";
import { continuation, continueConcept, inCourse } from "./continuation";
import {isLab} from "../api/engineering/contract";
import {mixedRef} from "../api/dsaChallenge/mixed";
import { isPilotRef } from "../api/theory/javaPilot";
import {SubjectShelf} from "./CasePreview";
import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  canFinish,
  networkRef,
  jvmRef,
  indexRef,
  isolationRef,
  locksRef,
  springRef,
  lldRef,
  hldRef,
  devopsRef,
  type RecallEpisode,
  ticketRef,
  validPosition,
  type Change,
  type Position,
  type Progress,
  type Write,
} from "../api/theory/contract";
import { draftSlot, localKey, readLocal, writeLocal } from "../utils/drafts";
import { api, ApiError } from "../utils/storageUtils";
import "./catalog.css";
import {
  coreLessonCatalog,
  type CoreLessonReference,
} from "../api/learning/coreCatalog";
import type { LearningReference } from "../api/learning/identity";
import { CoverArt } from "./film/CoverArt";
const Curriculum = splitView(() => import("./Curriculum"));
const FrontendPath = splitView(() => import("./frontend/FrontendPath"));
const DevopsPath = splitView(() => import("./devops/DevopsPath"));
const DesignPath = splitView(() => import("./design/DesignPath"));
const SpringPath = splitView(() => import("./spring/SpringPath"));
const SystemsPath = splitView(() => import("./systems/SystemsPath"));
const DatabasePath = splitView(() => import("./database/DatabasePath"));
const JavaStudyPath = splitView(() => import("./java/JavaStudyPath"));
const IndexFilm = splitView(() => import("./film/IndexFilm"));
const IsolationExplore = splitView(() =>
  import("./database/IsolationPlayer").then((module) => ({
    default: module.IsolationExplore,
  })),
);
const IsolationFilm = splitView(() =>
  import("./database/IsolationPlayer").then((module) => ({
    default: module.IsolationFilm,
  })),
);
const EpisodeFilm = splitView(() => import("./film/EpisodeFilm"));
type Mode = "watch" | "explore" | "quick";
function modeFromHash(): Mode {
  const [, slug, mode] = location.hash.split("/");
  return Object.values(paths).some((path) => path === slug) &&
    (mode === "watch" || mode === "quick")
    ? mode
    : "explore";
}

import type { Suggestion } from "../api/theory/recommend";
const IndexEpisode = splitView(() => import("./indexes/IndexEpisode"));
const HeapEpisode = splitView(() => import("./jvm/HeapEpisode"));
const Revision = splitView(() => import("./recall/Revision"));
import {
  activities,
  isActivity,
  type Activity,
} from "../api/theory/visualRecall";
const Ticket = splitView(() =>
  import("./LastTicket").then((module) => ({ default: module.Studio })),
);
const Network = splitView(() => import("./network/Journey"));
const route = "/api/theory";
const collection = [
  {
    ref: ticketRef,
    subject: "Databases",
    title: "The Last Ticket",
    cover: "ticket",
    cue: "One seat. Two confirmations.",
    objective: "Find the stale check and repair it with one conditional write.",
    prerequisite: "Reading a SQL WHERE clause",
    related: "Transactions and service boundaries",
    minutes: "3–5 min",
  },
  {
    ref: networkRef,
    subject: "Networking",
    title: "The Journey of a Click",
    cover: "network",
    cue: "An address becomes a page.",
    objective:
      "Follow name resolution, connection setup and rendering. Compare a cache hit and a failure.",
    prerequisite: "Recognizing a browser address",
    related: "Connection reuse and service identity",
    minutes: "5–8 min",
  },
  {
    ref: jvmRef,
    subject: "Core Java",
    title: "Why is this object still reachable?",
    cover: "heap",
    cue: "The request returned. Its buffer stayed.",
    objective:
      "Trace two aliases and a service registry through a live object graph. Remove the final retaining path.",
    prerequisite: "Java variables and fields",
    related: "Object identity and garbage collection",
    minutes: "4–6 min",
  },
  {
    ref: indexRef,
    subject: "Databases",
    title: "Finding One in a Million",
    cover: "indexes",
    cue: "One order number. Which pages open?",
    objective:
      "Compare a full scan, a B+ tree lookup and a range that crosses leaf pages.",
    prerequisite: "Reading SQL filters and ranges",
    related: "Query plans and storage pages",
    minutes: "5–7 min",
  },
  {
    ref: isolationRef,
    subject: "Databases",
    title: "Same Query, Different Answer",
    cover: "indexes",
    cue: "Same SELECT. Why did inventory change?",
    objective: "Compare snapshot boundaries across two PostgreSQL connections.",
    prerequisite: "A transaction can commit or roll back",
    related: "MVCC and visibility",
    minutes: "4–6 min",
  },
] as const;
type Episode = (typeof collection)[number];
const load = (signal?: AbortSignal) =>
  api<{ records: Progress[]; suggestion: Suggestion }>(route, { signal });
const message = (cause: unknown) =>
  cause instanceof Error ? cause.message : "Progress is unavailable.";
type LocalDraft = {
  recall: Record<string, string>;
  expected: string | null;
  pending?: Write;
};
const blank = (record: Progress | null): LocalDraft => ({
  expected: record?.revision ?? null,
  recall: {},
});
const status = (record?: Progress) =>
  record?.completedAt
    ? "Completed"
    : record?.position
      ? "In progress"
      : "Not started";

const paths = {
  [jvmRef]: "jvm",
  [indexRef]: "indexes",
  [ticketRef]: "last-ticket",
  [isolationRef]: "isolation",
  [networkRef]: "journey",
  [locksRef]: "locks",
  [springRef]: "spring",
  [lldRef]: "lld",
  [hldRef]: "hld",
  [devopsRef]: "devops",
} as const;
function episodeFromHash() {
  const [, slug] = location.hash.split("/");
  return collection.find((episode) => paths[episode.ref] === slug);
}
function studyRoute() {
  const parts = location.hash.split("/");
  if (inCourse()) {
    const area = parts[2].split(":")[0];
    parts[1] = area === "oop" ? "java" : area;
  }
  return parts;
}
function databaseFromHash() {
  const [, segment, id] = studyRoute();
  if (segment !== "db" && segment !== "hibernate") return null;
  return {
    subject: segment,
    id: id || (segment === "db" ? "db:relational" : "hibernate:entities"),
  } as const;
}
const systemsStarts = { os: "os:processes", net: "net:layers" };
const systemsTitles = { os: "Operating Systems", net: "Computer Networks" };
function systemsFromHash() {
  const [, subject, id] = studyRoute();
  if (subject !== "os" && subject !== "net") return null;
  return { subject, id: id || systemsStarts[subject] } as const;
}
const designStarts = { lld: "lld:requirements", hld: "hld:requirements" };
const designTitles = { lld: "Low-Level Design", hld: "High-Level Design" };
type DesignSubject = keyof typeof designStarts;
function designFromHash() {
  const [, subject, id] = studyRoute();
  if (subject !== "lld" && subject !== "hld") return null;
  return { subject, id: id || designStarts[subject] } as const;
}
function frontendFromHash() {
  const [, area, id] = studyRoute();
  return area === "frontend" ? id || "frontend:forms" : null;
}
function devopsFromHash() {
  const [, subject, id] = studyRoute();
  return subject === "devops" ? id || "devops:git" : null;
}
function showCurriculumFromHash() {
  return location.hash === "#theory/curriculum";
}
function springFromHash() {
  const [, subject, id] = studyRoute();
  return subject === "spring" ? id || "spring:boot" : null;
}
function javaFromHash(): string | null {
  const [, segment, id] = studyRoute();
  return segment === "java" ? id || "java:types" : null;
}
function recallFromHash(): RecallEpisode {
  const [, segment, subject] = location.hash.split("/");
  if (segment === "recall" && subject === "jvm") return jvmRef;
  if (segment === "recall" && subject === "indexes") return indexRef;
  if (segment === "recall" && subject === "isolation") return isolationRef;
  if (segment === "recall" && subject === "locks") return locksRef;
  if (segment === "recall" && subject === "spring") return springRef;
  if (segment === "recall" && subject === "lld") return lldRef;
  if (segment === "recall" && subject === "hld") return hldRef;
  if (segment === "recall" && subject === "devops") return devopsRef;
  return networkRef;
}
function revisionFromHash(): Activity | undefined {
  const [, segment, subject, activity] = location.hash.split("/");
  const episode = recallFromHash();
  const key = episode === networkRef ? subject : activity;
  return segment === "recall" &&
    isActivity(key) &&
    (key !== "delayed" || episode === networkRef)
    ? key
    : undefined;
}

export default function WorkspaceStudio({
  onWritten,
  onCoreLesson,
  onPathStudy,
  onPathInterview,
  refresh,
}: {
  onWritten: (subject: "core" | "collections") => void;
  onCoreLesson: (ref: CoreLessonReference) => void;
  onPathStudy: (ref: LearningReference, section: "Learn" | "Practice") => void;
  onPathInterview: (ref: LearningReference) => void;
  refresh: number;
}) {
  const [records, setRecords] = useState<Progress[]>();
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [active, setActive] = useState(episodeFromHash);
  const [recallRef, setRecallRef] = useState(recallFromHash);
  const [suggestion, setSuggestion] = useState<Suggestion>();
  const [dismissed, setDismissed] = useState("");
  const [mode, setMode] = useState(modeFromHash);
  const [study, setStudy] = useState(javaFromHash);
  const [designStudy, setDesignStudy] = useState(designFromHash);
  const [recentDesign, setRecentDesign] = useState(() => ({
    lld: readLocal<string>(localKey("lld-visual-concept")),
    hld: readLocal<string>(localKey("hld-visual-concept")),
  }));
  usePositionChanges();
  const cursor = continuation()?.hash;
  const resumeArea = (area: string, prior?: string) =>
    cursor?.startsWith("#theory/" + area + "/") ? cursor.split("/")[2] : prior;
  function resumeVisual(id: string | undefined, start: () => void) {
    if (id) location.hash = continueConcept(id);
    else start();
  }
  function openDesignStudy(subject: DesignSubject, id: string) {
    writeLocal(localKey(subject + "-visual-concept"), id);
    setRecentDesign((previous) => ({ ...previous, [subject]: id }));
    setDesignStudy({ subject, id });
    history.replaceState(null, "", location.pathname + location.search + "#theory/" + subject + "/" + id);
  }
  const [showCurriculum, setShowCurriculum] = useState(showCurriculumFromHash);
  const [frontend, setFrontend] = useState(frontendFromHash);
  const [devopsStudy, setDevopsStudy] = useState(devopsFromHash);
  const devopsKey = localKey("devops-visual-concept");
  const [recentDevops, setRecentDevops] = useState(() => readLocal<string>(devopsKey));
  function openDevopsStudy(id: string) {
    writeLocal(devopsKey, id);
    setRecentDevops(id);
    setDevopsStudy(id);
    history.replaceState(null, "", location.pathname + location.search + "#theory/devops/" + id);
  }
  const [springStudy, setSpringStudy] = useState(springFromHash);
  const springKey = localKey("spring-visual-concept");
  const [recentSpring, setRecentSpring] = useState(() =>
    readLocal<string>(springKey),
  );
  function openSpringStudy(id: string) {
    writeLocal(springKey, id);
    setRecentSpring(id);
    setSpringStudy(id);
    history.replaceState(
      null,
      "",
      location.pathname + location.search + "#theory/spring/" + id,
    );
  }
  const [systemsStudy, setSystemsStudy] = useState(systemsFromHash);
  const [recentSystems, setRecentSystems] = useState(() => ({
    os: readLocal<string>(localKey("os-visual-concept")),
    net: readLocal<string>(localKey("net-visual-concept")),
  }));
  function openSystemsStudy(subject: "os" | "net", id: string) {
    setRecentSystems((previous) => ({ ...previous, [subject]: id }));
    writeLocal(localKey(subject + "-visual-concept"), id);
    setSystemsStudy({ subject, id });
    history.replaceState(
      null,
      "",
      location.pathname + location.search + "#theory/" + subject + "/" + id,
    );
  }
  const [databaseStudy, setDatabaseStudy] = useState(databaseFromHash);
  const [recentDb, setRecentDb] = useState(() =>
    readLocal<string>(localKey("db-visual-concept")),
  );
  const [recentOrm, setRecentOrm] = useState(() =>
    readLocal<string>(localKey("hibernate-visual-concept")),
  );
  function openDatabaseStudy(subject: "db" | "hibernate", id: string) {
    (subject === "db" ? setRecentDb : setRecentOrm)(id);
    writeLocal(localKey(subject + "-visual-concept"), id);
    setDatabaseStudy({ subject, id });
    history.replaceState(
      null,
      "",
      location.pathname + location.search + "#theory/" + subject + "/" + id,
    );
  }
  const studyKey = localKey("java-visual-concept");
  const [recentConcept, setRecentConcept] = useState(() =>
    readLocal<string>(studyKey),
  );
  function openJavaStudy(id: string) {
    setRecentConcept(id);
    writeLocal(studyKey, id);
    setStudy(id);
    history.replaceState(
      null,
      "",
      location.pathname + location.search + "#theory/java/" + id,
    );
  }
  function openEpisode(item?: Episode, nextMode: Mode = "explore") {
    setMode(nextMode);
    setStudy(null);
    setShowCurriculum(false);
    setFrontend(null);
    setDevopsStudy(null);
    setSpringStudy(null);
    setDesignStudy(null);
    setSystemsStudy(null);
    setDatabaseStudy(null);
    setRevision(undefined);
    setActive(item);
    history.replaceState(
      null,
      "",
      location.pathname +
        location.search +
        ("#theory" +
          (item
            ? "/" +
              paths[item.ref] +
              (nextMode !== "explore" ? "/" + nextMode : "")
            : "")),
    );
    if (!item) setReload((n) => n + 1);
  }
  const [revision, setRevision] = useState(revisionFromHash);
  useEffect(() => {
    const navigate = () => {
      setStudy(javaFromHash());
      setShowCurriculum(showCurriculumFromHash());
      setFrontend(frontendFromHash());
      setDevopsStudy(devopsFromHash());
      setSpringStudy(springFromHash());
      setDesignStudy(designFromHash());
      setSystemsStudy(systemsFromHash());
      setDatabaseStudy(databaseFromHash());
      setRevision(revisionFromHash());
      setActive(episodeFromHash());
      setMode(modeFromHash());
      setRecallRef(recallFromHash());
      setRecords(undefined);
      setReload((n) => n + 1);
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  function openRevision(task?: Activity, ref: RecallEpisode = recallRef) {
    setActive(undefined);
    setRecallRef(ref);
    history.replaceState(
      null,
      "",
      location.pathname +
        location.search +
        (task
          ? "#theory/recall/" +
            (ref === networkRef ? "" : paths[ref] + "/") +
            task
          : "#theory"),
    );
    if (!revision || !task) {
      setRecords(undefined);
      setReload((n) => n + 1);
    }
    setRevision(task);
  }
  const [subject, setSubject] = useState("All subjects");
  const title = useRef<HTMLHeadingElement>(null);
  function received(record: Progress) {
    setRecords((rows) => [
      ...(rows ?? []).filter((row) => row._id !== record._id),
      record,
    ]);
  }
  useEffect(() => {
    const controller = new AbortController();
    if (inCourse()) return;
    void load(controller.signal)
      .then(({ records, suggestion }) => {
        if (!controller.signal.aborted) {
          setRecords(records);
          setSuggestion(suggestion);
          setError("");
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(message(failure));
      });
    return () => controller.abort();
  }, [refresh, reload]);
  useEffect(() => {
    if (!active) title.current?.focus();
  }, [active]);
  const olderEditions = records?.some(
    (record) =>
      !isPilotRef(record._id) && record._id !== locksRef &&
      record._id !== springRef &&
      record._id !== lldRef &&
      record._id !== hldRef &&
      record._id !== devopsRef &&
      !collection.some((item) => item.ref === record._id),
  );
  const latest = records
    ?.filter(
      (row) =>
        collection.some((item) => item.ref === row._id) &&
        validPosition(row._id, row.position),
    )
    .sort(
      (a, b) =>
        b.updatedAt.localeCompare(a.updatedAt) || a._id.localeCompare(b._id),
    )[0];
  const resume = collection.find((item) => item.ref === latest?._id);
  const journeyRecord = records?.find((row) => row._id === networkRef) ?? null;
  const visual = journeyRecord?.visual;
  const unfinished = activities.find(
    (task) => visual?.attempts[task] && !visual.attempts[task]?.exposedAt,
  );
  const due =
    visual?.dueAt && !visual.attempts.delayed?.exposedAt
      ? visual.dueAt
      : undefined;
  const next: Activity =
    unfinished ??
    (due && Date.parse(due) <= Date.now()
      ? "delayed"
      : (activities.find(
          (task) => task !== "delayed" && !visual?.attempts[task]?.exposedAt,
        ) ?? "diagram"));
  if (showCurriculum)
    return <Suspense fallback={<p role="status">Opening the curriculum…</p>}><Curriculum /></Suspense>;
  if (frontend)
    return <Suspense fallback={<p role="status">Opening Frontend Engineering…</p>}>
      <FrontendPath key={frontend} id={frontend} choose={(id) => { location.hash = "#theory/frontend/" + id; }} back={() => openEpisode()} />
    </Suspense>;
  if (devopsStudy)
    return <Suspense fallback={<p role="status">Opening DevOps and Cloud…</p>}>
      <DevopsPath key={devopsStudy} id={devopsStudy} choose={openDevopsStudy} back={() => openEpisode()} />
    </Suspense>;
  if (designStudy)
    return (
      <Suspense fallback={<p role="status">Opening design path…</p>}>
        <DesignPath
          key={designStudy.id}
          {...designStudy}
          choose={(id) => openDesignStudy(designStudy.subject, id)}
          back={() => openEpisode()}
        />
      </Suspense>
    );
  if (springStudy)
    return (
      <Suspense fallback={<p role="status">Opening Spring Boot…</p>}>
        <SpringPath
          key={springStudy}
          id={springStudy}
          choose={openSpringStudy}
          back={() => openEpisode()}
        />
      </Suspense>
    );
  if (systemsStudy)
    return (
      <Suspense fallback={<p role="status">Opening the visual study path…</p>}>
        <SystemsPath
          key={systemsStudy.id}
          {...systemsStudy}
          choose={openSystemsStudy}
          back={() => openEpisode()}
        />
      </Suspense>
    );
  if (databaseStudy)
    return (
      <Suspense
        fallback={<p role="status">Opening the database visual path…</p>}
      >
        <DatabasePath
          key={databaseStudy.id}
          {...databaseStudy}
          choose={openDatabaseStudy}
          back={() => openEpisode()}
        />
      </Suspense>
    );
  if (study)
    return (
      <Suspense fallback={<p role="status">Opening the Java visual path…</p>}>
        <JavaStudyPath
          key={study}
          id={study}
          choose={openJavaStudy}
          back={() => openEpisode()}
          onStudy={onPathStudy}
          onInterview={onPathInterview}
        />
      </Suspense>
    );
  if (revision && records)
    return (
      <Suspense fallback={<p role="status">Opening revision…</p>}>
        <Revision
          key={recallRef + revision}
          episode={recallRef}
          task={revision}
          record={records.find((r) => r._id === recallRef) ?? null}
          onSaved={received}
          choose={openRevision}
          back={() => openRevision()}
        />
      </Suspense>
    );
  if (active && records)
    return (
      <PlayerSession
        key={active.ref}
        episode={active}
        mode={mode}
        onMode={(next) => openEpisode(active, next)}
        onInterview={() =>
          active.ref !== ticketRef && openRevision("interview", active.ref)
        }
        initial={records?.find((record) => record._id === active.ref) ?? null}
        onSaved={received}
        onRecall={() =>
          active.ref !== ticketRef && openRevision("diagram", active.ref)
        }
        onBack={() => openEpisode()}
      />
    );
  return (
    <section className="theory-catalog" aria-labelledby="theory-catalog-title">
      <header className="studio-feature">
        <div className="studio-feature-copy">
          <p>Database indexes · Illustrated episode</p>
          <h2 id="theory-catalog-title" tabIndex={-1} ref={title}>
            Finding One
            <br />
            <em>in a Million</em>
          </h2>
          <p>
            One order number. Ten scattered records. Can a database find the
            right page without opening every drawer?
          </p>
          <button
            className="studio-watch"
            disabled={!records}
            onClick={() => openEpisode(collection[3], "watch")}
          >
            ▶ Watch the episode
          </button>
        </div>
        <CoverArt kind="indexes" />
      </header>
      <nav className="theory-curriculum-entry" aria-label="Curriculum discovery">
        <a href="#theory/curriculum">Browse and search the curriculum</a>
        <span>11 subjects · 5 guided paths</span>
      </nav>
      <SubjectShelf/>
      {!records && !error && <p role="status">Loading saved episodes…</p>}
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            className="secondary-btn"
            onClick={() => setReload((v) => v + 1)}
          >
            Retry
          </button>
        </p>
      )}
      {records && (
        <>
          {olderEditions && (
            <p>
              Saved progress from another edition is kept separately. Open the
              current edition to begin a new bookmark.
            </p>
          )}
          {cursor && <p><a href={cursor}>Continue learning · {continuation()?.title}</a></p>}
          {resume && latest && (
            <section className="theory-resume" aria-label="Continue learning">
              <div>
                <small>Saved episode</small>
                <h3>{resume.title}</h3>
                <p>
                  Last saved · {latest.position?.scene.replaceAll("-", " ")} /{" "}
                  {latest.position?.frame.replaceAll("-", " ")}
                </p>
              </div>
              <button
                className="primary-btn"
                onClick={() => openEpisode(resume)}
              >
                Resume episode
              </button>
              <button
                className="secondary-btn"
                onClick={() => openEpisode(resume, "watch")}
              >
                Watch from bookmark
              </button>
            </section>
          )}
          <div className="theory-catalog-tools">
            <h3>Episodes</h3>
            <label>
              Subject{" "}
              <select
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              >
                {[
                  "All subjects",
                  "Hibernate",
                  "Operating Systems",
                  "Spring Boot",
                  "DevOps and Cloud",
                  "Frontend Engineering",
                  ...Object.values(designTitles),
                  ...new Set(collection.map((item) => item.subject)),
                ].map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="theory-cards">
            {collection
              .filter(
                (item) =>
                  subject === "All subjects" || item.subject === subject,
              )
              .map((item) => {
                const record = records.find((row) => row._id === item.ref);
                return (
                  <article key={item.ref} className="theory-card">
                    <CoverArt kind={item.cover} />
                    <div className="theory-card-copy">
                      <p className="theory-card-meta">
                        {item.subject} · {item.minutes} estimated{" "}
                        <span>{status(record)}</span>
                      </p>
                      <h3>{item.title}</h3>
                      <p className="theory-story">{item.cue}</p>
                      <details className="episode-details">
                        <summary>Lesson details</summary>
                        <p>{item.objective}</p>
                        <dl>
                          <dt>Before you begin</dt>
                          <dd>{item.prerequisite}</dd>
                          <dt>Related concepts</dt>
                          <dd>{item.related}</dd>
                        </dl>
                      </details>
                      <button
                        className="primary-btn"
                        onClick={() => openEpisode(item, "watch")}
                      >
                        Watch {item.title}
                      </button>
                      <button
                        className="secondary-btn"
                        onClick={() => openEpisode(item)}
                      >
                        {record?.position ? "Open" : "Start"} {item.title}
                      </button>
                      {item.ref === networkRef && (
                        <>
                          <button
                            className="secondary-btn"
                            onClick={() => openRevision(next, networkRef)}
                          >
                            Open visual revision
                          </button>
                          {due && (
                            <p>
                              Next voluntary recall ·{" "}
                              {new Date(due).toLocaleString()}
                            </p>
                          )}
                        </>
                      )}
                      {item.ref === indexRef && (
                        <button
                          className="secondary-btn"
                          onClick={() => openRevision("diagram", indexRef)}
                        >
                          Index recall
                        </button>
                      )}
                      {item.ref === jvmRef && (
                        <button
                          className="secondary-btn"
                          onClick={() => openRevision("diagram", jvmRef)}
                        >
                          JVM recall
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
          </div>

          {(["lld", "hld"] as const)
            .filter((area) => subject === "All subjects" || subject === designTitles[area])
            .map((area) => (
              <section key={area} className="theory-java-links" aria-labelledby={"theory-" + area + "-link"}>
                <h3 id={"theory-" + area + "-link"}>{designTitles[area]}{area === "lld" && " and Design Patterns"}</h3>
                <button className="secondary-btn" onClick={() => resumeVisual(resumeArea(area, recentDesign[area]), () => openDesignStudy(area, designStarts[area]))}>
                  {(resumeArea(area, recentDesign[area]) ? "Continue " : "Open ") + designTitles[area]}
                </button>
              </section>
            ))}
          {(subject === "All subjects" || subject === "Frontend Engineering") && (
            <section className="theory-java-links" aria-labelledby="theory-frontend-link">
              <h3 id="theory-frontend-link">Frontend Engineering</h3>
              <a className="secondary-btn" href={resumeArea("frontend") ? cursor : "#theory/frontend/frontend:forms"}>
                {resumeArea("frontend") ? "Continue" : "Open"} Frontend Engineering
              </a>
            </section>
          )}
          {(subject === "All subjects" || subject === "DevOps and Cloud") && (
            <section className="theory-java-links" aria-labelledby="theory-devops-link">
              <h3 id="theory-devops-link">DevOps and Cloud</h3>
              <button className="secondary-btn" onClick={() => resumeVisual(resumeArea("devops", recentDevops), () => openDevopsStudy("devops:git"))}>
                {resumeArea("devops", recentDevops) ? "Continue DevOps and Cloud" : "Open DevOps and Cloud"}
              </button>
            </section>
          )}
          {(subject === "All subjects" || subject === "Spring Boot") && (
            <section
              className="theory-java-links"
              aria-labelledby="theory-spring-link"
            >
              <h3 id="theory-spring-link">
                Spring Boot and Backend Engineering
              </h3>
              <button
                className="secondary-btn"
                onClick={() => resumeVisual(resumeArea("spring", recentSpring), () => openSpringStudy("spring:boot"))}
              >
                {resumeArea("spring", recentSpring) ? "Continue Spring Boot" : "Open Spring Boot"}
              </button>
            </section>
          )}
          {(subject === "All subjects" ||
            subject === "Operating Systems" ||
            subject === "Networking") && (
            <section
              className="theory-java-links"
              aria-labelledby="theory-systems-links"
            >
              <h3 id="theory-systems-links">Systems and networking</h3>
              {(["os", "net"] as const)
                .filter(
                  (area) =>
                    subject === "All subjects" ||
                    subject ===
                      (area === "os" ? "Operating Systems" : "Networking"),
                )
                .map((area) => (
                  <button
                    className="secondary-btn"
                    key={area}
                    onClick={() =>
                      resumeVisual(resumeArea(area, recentSystems[area]), () => openSystemsStudy(area, systemsStarts[area]))
                    }
                  >
                    {resumeArea(area, recentSystems[area]) ? "Continue " : "Open "}
                    {systemsTitles[area]}
                  </button>
                ))}
            </section>
          )}
          {(subject === "All subjects" ||
            subject === "Databases" ||
            subject === "Hibernate") && (
            <section
              className="theory-java-links"
              aria-labelledby="theory-data-links-title"
            >
              <h3 id="theory-data-links-title">Database learning paths</h3>
              {subject !== "Hibernate" && (
                <button
                  className="primary-btn"
                  onClick={() =>
                    resumeVisual(resumeArea("db", recentDb), () => openDatabaseStudy("db", "db:relational"))
                  }
                >
                  {resumeArea("db", recentDb) ? "Continue DBMS and SQL" : "Open DBMS and SQL"}
                </button>
              )}
              {subject !== "Databases" && (
                <button
                  className="secondary-btn"
                  onClick={() =>
                    resumeVisual(resumeArea("hibernate", recentOrm), () => openDatabaseStudy("hibernate", "hibernate:entities"))
                  }
                >
                  {resumeArea("hibernate", recentOrm)
                    ? "Continue Hibernate and ORM"
                    : "Open Hibernate and ORM"}
                </button>
              )}
            </section>
          )}
          {(subject === "All subjects" || subject === "Core Java") && (
            <section
              className="theory-java-links"
              aria-labelledby="theory-java-links-title"
            >
              <h3 id="theory-java-links-title">Core Java and OOPs</h3>
              <button
                className="primary-btn"
                onClick={() => resumeVisual(resumeArea("java", recentConcept), () => openJavaStudy("java:types"))}
              >
                {resumeArea("java", recentConcept)
                  ? "Continue Java visual path"
                  : "Open Java visual path"}
              </button>
              {(
                [
                  [coreLessonCatalog.values.ref, "One order, two names"],
                  [coreLessonCatalog.records.ref, "Freeze an order snapshot"],
                ] as const
              ).map(([ref, title]) => (
                <button
                  className="secondary-btn"
                  key={ref}
                  onClick={() => onCoreLesson(ref)}
                >
                  {title}
                </button>
              ))}
            </section>
          )}
          {suggestion && dismissed !== JSON.stringify(suggestion) && (
            <section
              className="theory-resume"
              aria-label="Suggested next activity"
            >
              <div>
                <small>Suggested next activity</small>
                <h3>{suggestion.title}</h3>
                <p>{suggestion.reason}</p>
              </div>
              <div>
                <button
                  className="secondary-btn"
                  onClick={() =>
                    suggestion.task && !isLab(suggestion.episode) && suggestion.episode!==mixedRef && !isPilotRef(suggestion.episode) && suggestion.episode !== ticketRef
                      ? openRevision(suggestion.task, suggestion.episode)
                      : openEpisode(
                          collection.find(
                            (item) => item.ref === suggestion.episode,
                          ),
                        )
                  }
                >
                  Open suggestion
                </button>{" "}
                <button
                  className="secondary-btn"
                  onClick={() => setDismissed(JSON.stringify(suggestion))}
                >
                  Dismiss
                </button>
              </div>
            </section>
          )}
        </>
      )}
      <section className="theory-written">
        <h3>Written learning</h3>
        <div>
          <button className="secondary-btn" onClick={() => onWritten("core")}>
            Core Java
          </button>
          <button
            className="secondary-btn"
            onClick={() => onWritten("collections")}
          >
            Java Collections
          </button>
        </div>
      </section>
    </section>
  );
}

function PlayerSession({
  episode,
  mode,
  onMode,
  onInterview,
  initial,
  onSaved,
  onBack,
  onRecall,
}: {
  onRecall: () => void;
  mode: Mode;
  onMode: (mode: Mode) => void;
  onInterview: () => void;
  episode: Episode;
  initial: Progress | null;
  onSaved: (record: Progress) => void;
  onBack: () => void;
}) {
  const slot = draftSlot("theory:" + episode.ref);
  const [record, setRecord] = useState(initial);
  const [local, setLocal] = useState(
    () => readLocal<LocalDraft>(slot) ?? blank(initial),
  );
  const [mounted, setMounted] = useState(0);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [storageWarning, setStorageWarning] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [reset, setReset] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);
  const [openingAt, setOpeningAt] = useState(() =>
    validPosition(episode.ref, local.pending?.change.position)
      ? local.pending.change.position
      : validPosition(episode.ref, initial?.position)
        ? initial.position
        : null,
  );
  const incompatible =
    record?.position && !validPosition(episode.ref, record.position);
  const onPosition = useCallback((next: Position) => setPosition(next), []);

  function retain(draft: LocalDraft, clean = false) {
    setLocal(draft);
    setStorageWarning(!writeLocal(slot, clean ? undefined : draft));
  }
  async function send(pending: Write, draft: LocalDraft, exit = false) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    retain({ ...draft, pending });
    try {
      const { record: saved } = await api<{ record: Progress }>(
        route + "/" + encodeURIComponent(episode.ref),
        {
          method: "PUT",
          body: JSON.stringify(pending),
        },
      );
      setRecord(saved);
      retain(blank(saved), true);
      onSaved(saved);
      setConflict(false);
      setNotice("Progress saved.");
      if (pending.change.position === null) {
        setOpeningAt(null);
        setMounted((value) => value + 1);
      }
      if (exit) onBack();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 409)
        setConflict(true);
      setError(message(failure));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function save(change: Change, exit = false) {
    const pending = {
      expected: local.expected,
      operation: crypto.randomUUID(),
      change: {
        ...(Object.keys(local.recall).length ? { recall: local.recall } : {}),
        ...change,
      },
    };
    void send(pending, local, exit);
  }
  async function compare() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const { records } = await load();
      const remote = records.find((row) => row._id === episode.ref) ?? null;
      setRecord(remote);
      if (remote) onSaved(remote);
      setNotice("Saved version loaded. Choose which changes to keep.");
      setError("");
      setConflict(true);
    } catch (failure) {
      setError(message(failure));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function resolve(keepLocal: boolean) {
    if (!local.pending) return;
    const { prediction, revealRecall } = local.pending.change;
    const change = keepLocal
      ? local.pending.change
      : {
          ...(prediction ? { prediction } : {}),
          ...(revealRecall ? { revealRecall } : {}),
        };
    const draft = keepLocal ? local : blank(record);
    if (Object.keys(change).length) {
      void send(
        {
          expected: record?.revision ?? null,
          operation: crypto.randomUUID(),
          change,
        },
        draft,
        !keepLocal,
      );
    } else {
      retain(blank(record), true);
      setOpeningAt(
        validPosition(episode.ref, record?.position) ? record.position : null,
      );
      setMounted((n) => n + 1);
      setConflict(false);
      setError("");
    }
  }

  const Player =
    episode.ref === ticketRef
      ? Ticket
      : episode.ref === jvmRef
        ? HeapEpisode
        : episode.ref === indexRef
          ? IndexEpisode
          : episode.ref === isolationRef
            ? IsolationExplore
            : Network;
  const blocked = busy || !!local.pending;
  const reloadComparison = conflict && !!notice;
  const immersive = mode !== "explore";
  function changeMode(
    next: Mode,
    start: Position | null = position ?? openingAt,
  ) {
    if (next === mode) return;
    setOpeningAt(start);
    onMode(next);
  }
  const saveControls = (
    <div className="theory-save" aria-label="Progress controls">
      <button
        className="primary-btn"
        disabled={blocked || !position}
        onClick={() => position && save({ position })}
      >
        Save progress
      </button>
      {position && canFinish(episode.ref, position) && !record?.completedAt && (
        <button
          className="secondary-btn"
          disabled={blocked}
          onClick={() => save({ position, finish: true })}
        >
          Mark episode complete
        </button>
      )}
      {record?.position && !reset && (
        <button
          className="secondary-btn"
          disabled={blocked}
          onClick={() => setReset(true)}
        >
          Reset bookmark
        </button>
      )}
      {reset && (
        <div>
          <p>
            Reset the saved position. Your recall drafts, completion and answer
            exposure will be kept.
          </p>
          <button
            className="secondary-btn"
            disabled={blocked}
            onClick={() => {
              setReset(false);
              save({ position: null });
            }}
          >
            Confirm reset
          </button>{" "}
          <button className="secondary-btn" onClick={() => setReset(false)}>
            Cancel
          </button>
        </div>
      )}
      {incompatible && (
        <p role="status">
          The saved scene is unavailable in this edition. The episode opened
          from its beginning.
        </p>
      )}
      {busy && <p role="status">Saving or checking progress…</p>}
      {notice && (
        <p role="status">
          {immersive &&
          notice === "Progress saved." &&
          record?.position &&
          position &&
          (record.position.frame !== position.frame ||
            record.position.scene !== position.scene ||
            record.position.scenario !== position.scenario)
            ? "The bookmark is saved at an earlier chapter."
            : notice}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {storageWarning && (
        <p role="alert">
          Browser draft storage is unavailable. Keep this tab open until the
          server confirms the save.
        </p>
      )}
      {Object.keys(local.recall).length > 0 && !local.pending && (
        <p>Recall edits are on this device. Save to sync them.</p>
      )}
      {local.pending && !busy && !conflict && (
        <button
          className="secondary-btn"
          onClick={() => void send(local.pending!, local)}
        >
          Retry saved draft
        </button>
      )}
      {conflict && !reloadComparison && (
        <button
          className="secondary-btn"
          disabled={busy}
          onClick={() => void compare()}
        >
          Compare saved progress
        </button>
      )}
      {reloadComparison && (
        <div className="theory-conflict">
          <p>
            Server bookmark ·{" "}
            {record?.position
              ? record.position.scene + " / " + record.position.frame
              : "No bookmark"}
          </p>
          <p>
            Your pending bookmark ·{" "}
            {local.pending?.change.position
              ? local.pending.change.position.scene +
                " / " +
                local.pending.change.position.frame
              : "No new bookmark"}
          </p>
          {Object.keys(local.pending?.change.recall ?? {}).length > 0 && (
            <details>
              <summary>Compare recall edits</summary>
              {Object.entries(local.pending?.change.recall ?? {}).map(
                ([id, value]) => (
                  <div key={id}>
                    <strong>{id}</strong>
                    <p>Saved answer · {record?.recall[id] || "Empty"}</p>
                    <p>Pending answer · {value || "Empty"}</p>
                  </div>
                ),
              )}
            </details>
          )}
          <button
            className="secondary-btn"
            disabled={busy}
            onClick={() => resolve(true)}
          >
            Keep my edits
          </button>{" "}
          <button
            className="secondary-btn"
            disabled={busy}
            onClick={() => resolve(false)}
          >
            Use saved version
          </button>
        </div>
      )}
    </div>
  );
  return (
    <section
      className={"theory-session" + (immersive ? " film-session" : "")}
      aria-label={episode.title}
    >
      <header className="theory-player-bar">
        <button className="secondary-btn" onClick={onBack}>
          All episodes
        </button>
        <div>
          <strong>{episode.title}</strong>
          <span>
            {record?.completedAt
              ? "Completed · viewing progress only"
              : "Private viewing progress"}
          </span>
        </div>
        {mode !== "quick" && (
          <button
            className="secondary-btn"
            disabled={blocked || !position}
            onClick={() => position && save({ position }, true)}
          >
            Save and exit
          </button>
        )}
      </header>
      {!immersive && saveControls}
      <nav className="film-modes" aria-label="Learning modes">
        {(
          [
            ["watch", "Watch & Learn"],
            ["explore", "Explore & Experiment"],
            ["quick", "Quick Revision"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            aria-current={value === mode ? "page" : undefined}
            disabled={blocked}
            onClick={() => changeMode(value)}
          >
            {label}
          </button>
        ))}
        {episode.ref !== ticketRef && (
          <button disabled={blocked} onClick={onInterview}>
            Interview Mode
          </button>
        )}
      </nav>
      <fieldset className="theory-player-field" disabled={blocked}>
        <legend className="theory-sr">Episode controls and practice</legend>
        <div className={immersive ? "film-surface" : "theory-studio"}>
          <Suspense fallback={<p role="status">Opening the episode…</p>}>
            {immersive ? (
              episode.ref === isolationRef ? (
                <IsolationFilm
                  key={mounted + mode}
                  initial={openingAt}
                  quick={mode === "quick"}
                  onPosition={onPosition}
                  onExplore={() => changeMode("explore")}
                  onRecall={onRecall}
                />
              ) : episode.ref === indexRef ? (
                <IndexFilm
                  key={mounted + mode}
                  initial={openingAt}
                  quick={mode === "quick"}
                  onPosition={onPosition}
                  onExplore={() =>
                    changeMode("explore", {
                      scene: "index",
                      scenario: "gap",
                      frame: "intro",
                    })
                  }
                  onRecall={onRecall}
                />
              ) : (
                <EpisodeFilm
                  id={episode.ref}
                  title={episode.title}
                  subject={episode.subject}
                  key={mounted + mode}
                  initial={openingAt}
                  quick={mode === "quick"}
                  onPosition={onPosition}
                  onExplore={() =>
                    changeMode(
                      "explore",
                      episode.ref === ticketRef
                        ? { scene: "race", scenario: "B", frame: "start" }
                        : episode.ref === networkRef
                          ? { scene: "trace", scenario: "warm", frame: "url" }
                          : {
                              scene: "trace",
                              scenario: "local",
                              frame: "empty",
                            },
                    )
                  }
                  onRecall={onRecall}
                />
              )
            ) : (
              <Player
                key={mounted}
                onRecall={onRecall}
                practice={{
                  initial: openingAt,
                  recall: { ...record?.recall, ...local.recall },
                  predictions: record?.predictions ?? {},
                  recallExposed: !!record?.recallExposedAt,
                  onPosition,
                  onRecall: (id, value) => {
                    setNotice("");
                    retain({
                      ...local,
                      recall: { ...local.recall, [id]: value },
                    });
                  },
                  onPredict: (id, choice) => {
                    if (position)
                      save({ position, prediction: { id, choice } });
                  },
                  onRevealRecall: () => {
                    if (position) save({ position, revealRecall: true });
                  },
                }}
              />
            )}
          </Suspense>
        </div>
      </fieldset>
      {immersive && (mode === "watch" || !!local.pending) && saveControls}
      {!immersive && (
        <div className="theory-bottom-actions">
          <button
            className="secondary-btn"
            disabled={blocked || !position}
            onClick={() => position && save({ position }, true)}
          >
            Save and return to episodes
          </button>
        </div>
      )}
    </section>
  );
}
