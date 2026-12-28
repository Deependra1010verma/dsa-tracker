import { useRuntimeCheck } from "../../hooks/useRuntimeCheck";
import { useEffect, useRef, useState } from "react";
import { EditorView, basicSetup } from "codemirror";
import { sql, PostgreSQL } from "@codemirror/lang-sql";
import { oneDark } from "@codemirror/theme-one-dark";
import { api, ApiError } from "../../utils/storageUtils";
import { draftSlot, readLocal, writeLocal } from "../../utils/drafts";
import { planExperiment, type View, type Mode, type Outcome } from "../../api/postgres/contract";
import Results from "./Results";
import "../code/lab.css";
import "./workspace.css";
type Draft = { source: string; expected: string; undo?: string; pending?: string; clean?: boolean };
function tables(schema: string) {
  const map: Record<string, string[]> = {};
  for (const row of schema.matchAll(/create table (\w+)\s*\(([^;]+)/gi)) {
    map[row[1]] = row[2]
      .split(",")
      .map((x) => x.trim().split(/\s/)[0])
      .filter((n) => /^[a-z_]+$/.test(n));
  }
  return map;
}
function Sheet({
  source,
  schema,
  edit,
  select,
}: {
  source: string;
  schema: string;
  edit: (text: string) => void;
  select: (text: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const cm = new EditorView({
      parent: host.current!,
      doc: source,
      extensions: [
        basicSetup,
        EditorView.lineWrapping,
        sql({ dialect: PostgreSQL, schema: tables(schema) }),
        ...(document.documentElement.dataset.theme === "dark" ? [oneDark] : []),
        EditorView.contentAttributes.of({ "aria-label": "SQL editor", spellcheck: "false" }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) edit(u.state.doc.toString());
          if (u.selectionSet || u.docChanged)
            select(u.state.sliceDoc(u.state.selection.main.from, u.state.selection.main.to));
        }),
      ],
    });
    cm.scrollDOM.tabIndex = 0;
    cm.scrollDOM.setAttribute("aria-label", "Scrollable SQL");
    cm.scrollDOM.setAttribute("role", "group");
    return () => cm.destroy();
  }, []);
  return <div className="code-sheet" ref={host} />;
}
export default function Workspace({
  id,
  pick,
  close,
}: {
  id: string;
  pick: (id: string) => void;
  close: () => void;
}) {
  const beginner = id.startsWith("pg17-first-");
  const endpoint = "/api/postgres/" + id,
    slot = draftSlot("pg:" + id);
  const ref = useRef<HTMLDialogElement>(null),
    selection = useRef(""),
    live = useRef<Draft | undefined>(undefined),
    lock = useRef(false);
  const [lastSource, setLastSource] = useState("");
  const [view, setView] = useState<View>(),
    [draft, setDraft] = useState<Draft>(),
    [key, reset] = useState(0),
    [notice, message] = useState(""),
    [busy, wait] = useState(""),
    [help, assist] = useState(false),
    [out, result] = useState<Outcome>(),
    [previous, compare] = useState<string>(),
    [online, network] = useState(navigator.onLine);
  const dirty = draft?.source !== view?.source,
    conflict = view && draft && dirty && draft.expected !== view.version;
  function keep(next: Draft) {
    live.current = next;
    setDraft(next);
    if (!writeLocal(slot, next)) message("Device storage full. Keep this editor open until saved.");
  }
  function replace(source: string) {
    const d = live.current!;
    keep({ ...d, source, undo: d.source, clean: false });
    selection.current = "";
    reset((n) => n + 1);
  }
  const reading = useRef(0);
  useRuntimeCheck(endpoint, view?.checking, setView);
  async function refresh(opening = false) {
    const turn = ++reading.current;
    try {
      const v = await api<View>(endpoint + (opening ? "?view=editor" : ""));
      if (turn !== reading.current) return;
      setView(v);
      const local = live.current ?? readLocal<Draft>(slot);
      const d =
        !local || (local.clean && !local.pending && local.source !== v.source)
          ? { source: v.source, expected: v.version, clean: true }
          : local;
      if (local && d.source !== local.source) {
        reset((n) => n + 1);
        selection.current = "";
      }
      const completed = d.pending && v.history.find((a) => a.op === d.pending);
      if (!v.busy && d.pending && !completed)
        message("The run was interrupted. Your draft is available for retry.");
      if (!local || completed || d.source === v.source)
        keep({ ...d, expected: v.version, pending: v.busy, clean: d.source === v.source });
      else keep({ ...d, pending: v.busy });
    } catch (e) {
      if (turn !== reading.current) return;
      message(e instanceof ApiError ? e.message : "Reconnect to load this workspace.");
    }
  }
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    void refresh(true);
    const online = () => {
        network(true);
        if (!lock.current) void refresh();
      },
      offline = () => network(false);
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    return () => {
      reading.current++;
      node.close();
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
    };
  }, []);
  const post = <T,>(body: object) =>
    api<T>(endpoint, { method: "POST", body: JSON.stringify(body) });
  async function perform(action: string, mode?: Mode) {
    if (lock.current || !draft || !view || conflict || !online) return;
    reading.current++;
    lock.current = true;
    wait(action);
    message("");
    const op = crypto.randomUUID();
    try {
      let d = live.current!;
      if (d.source.length > 8000) {
        message("Limit the draft to 8,000 characters.");
        return;
      }
      if (d.source !== view.source) {
        const saved = await post<{ version: string }>({
          action: "save",
          expected: d.expected,
          source: d.source,
          op: crypto.randomUUID(),
        });
        keep({
          ...live.current!,
          expected: saved.version,
          clean: live.current!.source === d.source,
        });
        setView(current => current && ({ ...current, source: d.source, version: saved.version }));
        d = { ...d, expected: saved.version };
      }
      if (action === "save") return;
      if (mode) {
        keep({ ...live.current!, pending: op });
        const r = await post<{ out: Outcome; version: string }>({
          action,
          op,
          mode,
          assisted: help,
          expected: d.expected,
          source: d.source,
          selection: selection.current,
        });
        if (r.out.plan && out?.plan) compare(out.plan);
        setLastSource(d.source);
        result(r.out);
        keep({ ...live.current!, expected: r.version, pending: undefined });
      } else {
        const r = await post<{ version: string }>({ action, op, expected: d.expected });
        keep({ ...live.current!, expected: r.version });
      }
      await refresh();
      window.dispatchEvent(new Event("learning-progress"));
    } catch (e) {
      message(
        e instanceof ApiError ? e.message : "Connection interrupted. Keep your draft and refresh.",
      );
      if (e instanceof ApiError && e.status === 409) await refresh();
    } finally {
      lock.current = false;
      wait("");
    }
  }
  useEffect(() => {
    if (!draft || !dirty || conflict || !online || busy || view?.busy || notice) return;
    const timer = setTimeout(() => void perform("save"), 750);
    return () => clearTimeout(timer);
  }, [draft, dirty, conflict, online, busy, notice, view?.busy]);
  useEffect(() => {
    if (!view?.busy || busy || !online) return;
    const timer = setTimeout(() => void refresh(), 900);
    return () => clearTimeout(timer);
  }, [view, busy, online]);
  const blocked = !!busy || !online || !!conflict || !!view?.busy;
  const canRun = !blocked && view?.ready && !!draft?.source.trim();
  async function format() {
    const before = live.current!.source;
    try {
      const { format } = await import("sql-formatter");
      const text = format(before, { language: "postgresql", keywordCase: "upper" });
      if (before === live.current?.source) replace(text);
    } catch {
      message("Could not format this statement. The original is preserved.");
    }
  }
  return (
    <dialog
      className="java-work pg-work"
      ref={ref}
      aria-labelledby="pg-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDownCapture={(e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          e.stopPropagation();
          if (canRun) {
            ref.current
              ?.querySelector<HTMLButtonElement>(e.shiftKey ? ".pg-submit" : ".submit-code")
              ?.focus();
            void perform("execute", e.shiftKey ? "submit" : "run");
          }
        }
      }}
    >
      <header>
        <div>
          <small>POSTGRESQL 17 · {view?.write ? "ISOLATED WRITES" : "READ ONLY"}</small>
          <h2 id="pg-title">{view?.title ?? "SQL workspace"}</h2>
        </div>
        <button onClick={close}>Return to activity</button>
      </header>
      {notice && (
        <p role="alert">
          {notice}{" "}
          <button
            onClick={() => {
              message("");
              void refresh();
            }}
          >
            Refresh saved work
          </button>
        </p>
      )}
      {view && draft && (
        <>
          {view.checking && <p data-checking="" role="status">Checking execution… You can edit now.</p>}
          {!view.checking && !view.ready && (
            <p>
              Execution unavailable. Editing still works. Start Docker and check the PostgreSQL
              image. <button onClick={() => void refresh()}>Retry connection</button>
            </p>
          )}
          <button type="button" className="jump-editor" onClick={event=>{
            const editor=event.currentTarget.parentElement?.querySelector<HTMLElement>(".cm-content");
            editor?.focus();
            editor?.scrollIntoView({block:"center"});
          }}>Jump to editor ↓</button>
          <div className="code-grid">
            <aside>
              <p>{view.prompt}</p>
              <details>
                <summary>Schema and sample records</summary>
                <pre>{view.schema}</pre>
              </details>
              <details>
                <summary>Table relationships</summary>
                {Object.entries(tables(view.schema)).map(([name, cols]) => (
                  <p key={name}>
                    <strong>{name}</strong> · {cols.join(", ")}
                  </p>
                ))}
                {view.schema
                  .match(/[\w]+ [^,();\n]+ references \w+/gi)
                  ?.map((s) => <pre key={s}>{s.replace(/ references /i, " → ")}</pre>) ?? (
                  <p>No declared foreign keys.</p>
                )}
              </details>
              <button
                disabled={!view.ready || blocked}
                onClick={() => void perform("execute", "inspect")}
              >
                Inspect tables
              </button>
              <details open>
                <summary>Expected example</summary>
                <pre>{view.expected.join("\n") || "No rows"}</pre>
              </details>
              <details>
                <summary>Hints and review</summary>
                <p>Hints and solution review mark future attempts as assisted.</p>
                {view.hintText.map((h) => (
                  <p key={h}>{h}</p>
                ))}
                {view.hint < 2 && (
                  <button disabled={blocked} onClick={() => void perform("hint")}>
                    Reveal hint
                  </button>
                )}
                {view.review && <p>{view.review}</p>}
                {view.solution ? (
                  <pre>{view.solution}</pre>
                ) : view.canReview ? (
                  <button disabled={blocked} onClick={() => void perform("reference")}>
                    Review solution
                  </button>
                ) : (
                  <p>Submit a working statement to unlock the reference.</p>
                )}
              </details>
              {!beginner && <details>
                <summary>Two-session investigation</summary>
                <p>
                  Predict what happens when two buyers need the last units. Replay a fresh
                  PostgreSQL trace of reads, locks, rollback, booking, duplicate charges and
                  deadlock recovery. This separate lab does not run your draft.
                </p>
                <button
                  disabled={blocked || !view.ready}
                  onClick={() => void perform("execute", "sessions")}
                >
                  Record A and B
                </button>
              </details>}
            </aside>
            <section>
              {conflict && (
                <div role="alert">
                  Saved work changed on another device.<pre>{view.source}</pre>
                  <button
                    onClick={() => keep({ ...draft, expected: view.version, undo: view.source })}
                  >
                    Keep my query
                  </button>
                  <button
                    onClick={() => {
                      replace(view.source);
                      keep({ ...live.current!, expected: view.version });
                    }}
                  >
                    Use saved query
                  </button>
                </div>
              )}
              <Sheet
                key={key}
                source={draft.source}
                schema={view.schema}
                edit={(source) => keep({ ...live.current!, source, clean: false })}
                select={(s) => (selection.current = s)}
              />
              <div className="code-actions">
                <button
                  className="submit-code"
                  disabled={!canRun}
                  onClick={() => void perform("execute", "run")}
                >
                  Run
                </button>
                <button
                  className="pg-submit"
                  disabled={!canRun}
                  onClick={() => void perform("execute", "submit")}
                >
                  Submit
                </button>
                <button disabled={!draft.source || blocked} onClick={format}>
                  Format
                </button>
                {draft.undo !== undefined && (
                  <button onClick={() => replace(draft.undo!)}>Undo replacement</button>
                )}
                {(view.busy || busy === "execute") && (
                  <button
                    onClick={() =>
                      void post({ action: "cancel", op: view.busy ?? live.current?.pending }).then(
                        () => refresh(),
                        () =>
                          message(
                            "Could not confirm cancellation. Refresh to check the saved run.",
                          ),
                      )
                    }
                  >
                    Cancel execution
                  </button>
                )}
                <small role="status">
                  {!online
                    ? "Offline · local draft"
                    : busy === "execute"
                      ? "Running…"
                      : busy
                        ? "Saving…"
                        : dirty
                          ? "Device draft"
                          : view.version
                            ? "Saved"
                            : "New query"}
                </small>
              </div>
              <small>
                Ctrl/⌘ + Enter runs selected SQL or all statements. Add Shift to submit the full
                draft. Every run uses fresh data. Last row set is graded.
              </small>
              {beginner ? <label>
                <input type="checkbox" checked={help || view.carriedHelp}
                  disabled={blocked || view.carriedHelp} onChange={(e) => assist(e.target.checked)} />
                {" "}Used help
              </label> : <details>
                <summary>Plans and controls</summary>
                <div className="code-actions">
                  <button disabled={!canRun} onClick={() => void perform("execute", "plan")}>
                    Explain
                  </button>
                  <button disabled={!canRun} onClick={() => void perform("execute", "analyze")}>
                    Explain analyze
                  </button>
                  {planExperiment(id) && (
                    <button
                      disabled={blocked || !view.ready}
                      onClick={() => void perform("execute", "compare")}
                    >
                      {id === "pg17-b-tree-1@1" ? "Compare sequential scan and B-tree" : "Compare active product index"}
                    </button>
                  )}
                  <button
                    disabled={blocked || !view.ready}
                    onClick={() => {
                      compare(undefined);
                      void perform("execute", "inspect");
                    }}
                  >
                    Reset dataset
                  </button>
                  <label>
                    <input
                      type="checkbox"
                      checked={help || view.carriedHelp}
                      disabled={blocked || view.carriedHelp}
                      onChange={(e) => assist(e.target.checked)}
                    />{" "}
                    Used help
                  </label>
                </div>
                <p>
                  Choose one statement for plans. ANALYZE runs it on disposable data. Reset loads a
                  fresh seed and keeps your query.
                </p>
              </details>}
              {out && lastSource !== draft.source && <small>Result from an earlier query</small>}
              {out && <Results key={out.ms + out.status} out={out} previous={previous} />}
              {view.next && (
                <button disabled={blocked || dirty} onClick={() => pick(view.next!)}>
                  {view.next.endsWith("-return") ? "Start delayed SQL" : "Try changed requirement"}
                </button>
              )}
              {view.due && !view.next && (
                <p>Independent revision opens {new Date(view.due).toLocaleDateString()}.</p>
              )}
              <details>
                <summary>Query history · {view.history.length}</summary>
                {view.history.map((a) => (
                  <details key={a.op}>
                    <summary>
                      {a.mode} · {a.result.status} · {a.result.ms} ms ·{" "}
                      {new Date(a.at).toLocaleString()} {a.assisted ? "· assisted" : ""}
                    </summary>
                    <div className="code-compare">
                      <pre>
                        Saved{"\n"}
                        {a.source}
                      </pre>
                      <pre>
                        Current{"\n"}
                        {draft.source}
                      </pre>
                    </div>
                    <button disabled={blocked} onClick={() => replace(a.source)}>
                      Restore query
                    </button>
                  </details>
                ))}
              </details>
            </section>
          </div>
        </>
      )}
    </dialog>
  );
}
