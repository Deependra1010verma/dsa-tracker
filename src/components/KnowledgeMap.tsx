import {SqlLaunch} from "./postgres/Launch";
import {Coding} from "./code/Launch";
import {PlanLink} from "./PlanLink";
import { useEffect, useState } from "react";
import { api } from "../utils/storageUtils";
import type { MapView } from "../api/knowledge/map";
import type { Destination } from "../api/tutor/contract";
import type { LearningReference } from "../api/learning/identity";
import { PatternGuide } from "./PatternGuide";
import "./knowledge-map.css";

type Open = (card: { destination: Destination }) => void;
const href = (id: string) => "#knowledge/" + id;
const date = (s: string) =>
  new Date(s).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const filters = [
  ["all", "All skills"],
  ["review", "Review signals"],
  ["revision", "Scheduled checks"],
  ["due", "Due now"],
];
export default function KnowledgeMap({
  open,
  refresh,
}: {
  open: Open;
  refresh: number;
}) {
  const [hash, route] = useState(location.hash);
  const [retry, reload] = useState(0);
  const [view, set] = useState<MapView>();
  const [error, fail] = useState("");
  const [path, search] = hash.split("?");
  const params = new URLSearchParams(search);
  const id = path.split("/")[1];
  if (id) params.set("id", id);
  const query = params.toString();
  useEffect(() => {
    const change = () => {
      route(location.hash);
      window.scrollTo(0, 0);
    };
    const update = () => reload((x) => x + 1);
    window.addEventListener("hashchange", change);
    window.addEventListener("online", update);
    window.addEventListener("focus", update);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("online", update);
      window.removeEventListener("focus", update);
    };
  }, []);
  useEffect(() => {
    const c = new AbortController();
    set(undefined);
    fail("");
    api<MapView>("/api/knowledge?" + query, { signal: c.signal })
      .then((data) => {
        if (!c.signal.aborted) set(data);
      })
      .catch((e) => {
        if (!c.signal.aborted) fail(e.message);
      });
    return () => c.abort();
  }, [query, retry, refresh]);
  const detail = view?.detail;
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(search);
    next.set(key, value);
    if (key !== "page") next.delete("page");
    location.hash = path + "?" + next;
  };
  const page = Number(params.get("page") ?? 0);
  return (
    <section className="kmap" aria-label="Knowledge map">
      <nav aria-label="Knowledge navigation">
        <a href="#knowledge">Browse skills</a>
        <a href={detail&&id?"#tutor?skill="+encodeURIComponent(id):"#tutor"}>Study tutor</a>
        <a href="#revision">Revision</a>
      </nav>
      {error ? (
        <p role="alert">
          {error}{" "}
          <button onClick={() => reload((x) => x + 1)}>Retry map</button>
        </p>
      ) : !view ? (
        <p role="status">Reading learning evidence…</p>
      ) : detail ? (
        <Detail
          key={detail.id}
          data={detail}
          open={open}
          params={params}
          change={change}
        />
      ) : (
        <>
          <header>
            <h2>Explore a skill</h2><PlanLink/>
            <p>
              Trace what a skill depends on, check your evidence and choose one
              next step.
            </p>
          </header>
          <form
            className="km-search"
            onSubmit={(e) => {
              e.preventDefault();
              change("q", String(new FormData(e.currentTarget).get("q") ?? ""));
            }}
          >
            <label>
              Subject
              <select
                value={params.get("subject") ?? ""}
                onChange={(e) => change("subject", e.target.value)}
              >
                <option value="">All subjects</option>
                {Object.entries(view.areas).map(([key, label]) => (
                  <option value={key} key={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Show
              <select
                value={params.get("filter") ?? "all"}
                onChange={(e) => change("filter", e.target.value)}
              >
                {filters.map(([k, n]) => (
                  <option value={k} key={k}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Find a skill
              <input
                type="search"
                name="q"
                defaultValue={params.get("q") ?? ""}
                maxLength={100}
                placeholder="Try isolation or heaps"
              />
            </label>
            <button>Search skills</button>
          </form>
          {view.mixed && (
            <p>
              <a href="#dsa/mixed">Mixed practice</a> ·{" "}
              {view.mixed.available
                ? "Available now"
                : "Next retrieval " + date(view.mixed.due)}
            </p>
          )}
          <div className="km-meta">
            {view.total} skills · Page {page + 1} of{" "}
            {Math.max(1, Math.ceil(view.total / view.pageSize))}
          </div>
          <ul className="km-list">
            {view.items.map((n) => (
              <li key={n.id}>
                <a href={href(n.id)}>
                  <small>{n.area}</small>
                  <strong>{n.name}</strong>
                  <span>
                    {n.state}
                    {n.scheduled && !n.due ? " · Recall scheduled" : ""}
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {!view.items.length && (
            <p>
              No matching skills in this view.{" "}
              <a href="#knowledge">Clear filters</a>
            </p>
          )}
          <div className="km-actions">
            {page > 0 && (
              <button onClick={() => change("page", String(page - 1))}>
                Previous skills
              </button>
            )}
            {(page + 1) * view.pageSize < view.total && (
              <button onClick={() => change("page", String(page + 1))}>
                More skills
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
function Detail({
  data: d,
  open,
  params,
  change,
}: {
  data: NonNullable<MapView["detail"]>;
  open: Open;
  params: URLSearchParams;
  change: (k: string, v: string) => void;
}) {
  const hint = d.hint;
  const pager = (key: string, n: number) => {
    const start = Number(params.get(key) ?? 0);
    return (
      <div className="km-actions">
        {start > 0 && (
          <button onClick={() => change(key, String(Math.max(start - 10, 0)))}>
            Previous
          </button>
        )}
        {start + 10 < n && (
          <button onClick={() => change(key, String(start + 10))}>
            More entries
          </button>
        )}
      </div>
    );
  };
  return (
    <>
      <header>
        <small>{d.area}</small>
        <h2>{d.name}</h2><SqlLaunch topic={d.id}/><Coding topic={d.id}/>
        {!!d.implementations?.length&&/^(spring|hibernate|frontend):/.test(d.id)&&<details><summary>{d.id.startsWith("frontend:")?"Browser evidence":"Persistence evidence"}</summary>{d.implementations.map(x=><p key={x.id}>{x.title} · {x.passed} protected passes{x.designRetained?" · delayed pass":x.changed?" · transfer":x.independent?" · unassisted":x.passed?" · assisted":""}</p>)}</details>}
        {(d.sqlWork?.length??0)>0&&<details><summary>SQL practice evidence</summary>
          {d.sqlWork?.map(item=><p key={item.id}>{item.title} · {item.runs} runs · {item.passed} protected passes{item.retained?" · delayed pass":item.transfer?" · independent change":item.independent?" · no recorded help":item.assisted?" · assisted":""}</p>)}
        </details>}
        <p>{d.objective}</p>
        <div className="km-actions">
          {d.route && (
            <a className="km-main" href={d.route}>
              Open lesson
            </a>
          )}
          {d.subject === "dsa" && (
            <a className="km-main" href="#dsa/mixed">
              Try mixed practice
            </a>
          )}
          {d.recall && (
            <>
              <a href={d.recall + "diagram"}>Recall diagram</a>
              <a href={d.recall + "transfer"}>Try transfer</a>
            </>
          )}
          {d.lesson && d.lesson !== d.route && (
            <a href={d.lesson}>Open interactive lesson</a>
          )}
          {d.practical.map(l=><a key={l.id} href={"#engineering/"+l.id}>Investigate · {l.title}</a>)}
          {d.prompt.map((id, i) => (
            <a key={id} href={"#career/interviews/practice/" + id}>
              {i ? "Interview case" : "Interview practice"}
            </a>
          ))}
        </div>
      </header>
      {hint && (
        <article className="km-hint">
          <small>Tutor suggestion · {hint.kind}</small>
          <h3>{hint.node.name}</h3>
          <p>{hint.reason}</p>
          <p>{hint.change}</p>
          {hint.target !== d.id && (
            <a href={href(hint.target)}>Explore {hint.node.name}</a>
          )}
        </article>
      )}
      <section className="km-evidence">
        <h3>Your evidence</h3>
        <strong>{d.state}</strong>
        <p>
          Evidence stays with this skill. A related success can guide practice
          without awarding credit. Review signals use the last 90 days.
        </p>
        {d.scheduled > 0 && (
          <>
            <h4>Scheduled checks</h4>
            {d.reminders.map((r) => (
              <p key={r.id}>
                {r.available ? "Due" : "Scheduled"} · {date(r.due)}{" "}
                <button onClick={() => open({ destination: r.open })}>
                  {r.title}
                </button>
              </p>
            ))}
            {pager("reminders", d.scheduled)}
          </>
        )}
        {d.id === "net:http" && d.scheduled === 0 && (
          <p>
            <a href="#theory/recall/diagram">Open diagram recall</a> to manage
            the optional three-day follow-up after comparison.
          </p>
        )}
        {d.events.length ? (
          <>
            <ol>
              {d.events.map((e, i) => (
                <li key={i}>
                  <b>{e.kind}</b> · {e.label}
                  {e.at && " · " + date(e.at)}
                  <details>
                    <summary>Source record</summary>
                    {e.source}
                  </details>
                </li>
              ))}
            </ol>
            {pager("offset", d.count)}
          </>
        ) : (
          <p>No linked observations yet. Try a recall or explain an example.</p>
        )}
      </section>
      {d.subject === "dsa" && (
        <section>
          <h3>Practice outside CareerOS</h3>
          {d.examples.length === 0 && (
            <p>
              No reviewed external problem available for this skill in your
              workspace.
            </p>
          )}
          <div className="km-actions">
            {d.examples.map((p) => (
              <button
                key={p.id}
                onClick={() =>
                  open({ destination: { kind: "problem", id: p.id } })
                }
              >
                {p.title}
              </button>
            ))}
          </div>
          <PatternGuide family={d.name} />
        </section>
      )}
      {d.java.length > 0 && (
        <div className="km-actions">
          {d.java.map((ref) => (
            <button
              key={ref}
              onClick={() =>
                open({
                  destination: {
                    kind: "java",
                    section: "Practice",
                    ref: ref as LearningReference,
                  },
                })
              }
            >
              Practice {ref.replace(/^java-|@1$/g, "").replaceAll("-", " ")}
            </button>
          ))}
        </div>
      )}
      {["Foundations", "Related skills", "Where this helps"].map((group, i) => {
        const items = d.links.filter((l) =>
          i === 2
            ? l.incoming
            : !l.incoming && l.kind.endsWith("prerequisite") === (i === 0),
        );
        return items.length ? (
          <section key={group}>
            <h3>{group}</h3>
            <ul className="km-path">
              {items.map((l) => (
                <li key={l.node.id}>
                  <small>
                    {l.kind} · {l.node.area}
                  </small>
                  <a href={href(l.node.id)}>{l.node.name}</a>
                  <p>{l.why}</p>
                  <span>{l.node.state}</span>
                  <details>
                    <summary>Relationship source</summary>
                    {l.source} · {l.status}
                  </details>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </>
  );
}
