import { useRuntimeCheck } from "../../hooks/useRuntimeCheck";
import { practicalTrackFor } from "../../api/learning/advancedJavaPractice";
import { useEffect, useRef, useState } from "react";
import {
  labels,
  validPath,
  validSource,
  type View,
  type Code,
  type Mode,
  type Source,
} from "../../api/execution/contract";
import { api, ApiError } from "../../utils/storageUtils";
import { draftSlot, readLocal, writeLocal } from "../../utils/drafts";
import { ApiClient } from "./ApiClient";
import { checkoutSeeds, advancedTask, operationsChains, isBoot } from "../../api/boot/catalog";
import { Preview } from "./Preview";
import { connected, deliveryPaths, browserChains, isBrowser, isGuidedBrowser, webPath } from "../../api/browser/catalog";
import Editor from "./Editor";
import "./lab.css";
type Local = { expected: string | null; source: Source; pending?: string; undo?: Source };
const same = (a: Source, b: Source) => JSON.stringify(a) === JSON.stringify(b);
const tips = {
  compile:
    "Compiler ki pehli error dekho. File aur line par type, spelling aur brackets check karo.",
  runtime: "Exception ki pehli Main.java line par input aur state check karo.",
  wrong: "Sample ko haath se trace karo. Empty input, boundaries aur output order bhi check karo.",
  memory: "Keep only the data needed for the next operation.",
  timeout: "Check the loop exit condition and any blocked threads.",
  output: "Reduce logs and check for a repeating print statement.",
  infrastructure: "Worker unavailable. Your code has no new assessment result.",
};
export default function Lab({
  id,
  close,
  switchTo,
}: {
  id: Code;
  close: () => void;
  switchTo: (code: Code) => void;
}) {
  const browser = isBrowser(id),
    mainFile =
      browser && id.endsWith("-checks")
        ? "Checks.json"
        : id === "ui-delegation"
          ? "shelf.js"
          : browser
            ? "Solution.tsx"
            : "Main.java";
  const [jump, jumpTo] = useState<{ file: string; line: number }>();
  const [filter, filterBy] = useState("active");
  const dialog = useRef<HTMLDialogElement>(null),
    slot = draftSlot("java-code-" + id),
    url = "/api/code/" + id;
  const [view, set] = useState<View>(),
    [local, update] = useState(() => readLocal<Local>(slot)),
    [file, choose] = useState(
      browser && history.state?.exercise === id && typeof history.state.file === "string"
        ? history.state.file
        : isBoot(id)
          ? "api/Api.java"
          : id.includes("desk-")
            ? "project/Solution.java"
            : mainFile,
    ),
    [generation, reset] = useState(0);
  useEffect(() => {
    if (browser && history.state?.exercise === id)
      history.replaceState({ ...history.state, file }, "");
  }, [browser, file, id]);
  const [message, notify] = useState(""),
    [busy, lock] = useState(false),
    [help, assist] = useState(false),
    [offline, off] = useState(!navigator.onLine);
  const live = useRef(local),
    saving = useRef(false),
    reading = useRef(0);
  function keep(data: Local) {
    live.current = data;
    update(data);
    if (!writeLocal(slot, data)) notify("Storage unavailable. Copy your work before closing.");
  }
  const pending = view?.pending ?? local?.pending;
  const conflict =
    view && local && local.expected !== view.version && !same(view.source, local.source);
  const dirty = view && local && !same(view.source, local.source);
  useRuntimeCheck(url, view?.checking, set);
  async function refresh(opening = false) {
    const turn = ++reading.current;
    try {
      const v = await api<View>(url + (opening ? "?view=editor" : ""));
      if (turn !== reading.current) return;
      const draft = live.current;
      if (draft?.pending && v.history.some((a) => a.op === draft.pending)) {
        keep({
          ...draft,
          expected: same(v.history.find((a) => a.op === draft.pending)!.source, v.source)
            ? v.version
            : draft.expected,
          pending: undefined,
        });
      } else if (!draft || same(v.source, draft.source)) {
        if (draft?.pending && !v.pending && !v.history.some((x) => x.op === draft.pending))
          notify("Run interrupted. No verified result received. Run again.");
        keep({ expected: v.version, source: v.source, undo: draft?.undo, pending: v.pending });
      } else if (draft.pending && !v.pending) keep({ ...draft, pending: undefined });
      set(v);
    } catch (error) {
      if (turn !== reading.current) return;
      notify(
        error instanceof ApiError
          ? error.message
          : "Cannot reach the workspace. Reconnect to sync and execute.",
      );
    }
  }
  useEffect(() => {
    const el = dialog.current!;
    const before = document.activeElement;
    el.showModal();
    void refresh(true);
    const online = () => {
        off(false);
        void refresh();
      },
      lost = () => off(true);
    window.addEventListener("online", online);
    window.addEventListener("offline", lost);
    return () => {
      reading.current++;
      el.close();
      if (browser && before instanceof HTMLElement && before.isConnected) before.focus();
      window.removeEventListener("online", online);
      window.removeEventListener("offline", lost);
    };
  }, []);
  useEffect(() => {
    if (pending && !offline) {
      const t = setInterval(() => void refresh(), 1100);
      return () => clearInterval(t);
    }
  }, [pending, offline]);
  const post = (body: object) =>
    api<{ version: string }>(url, { method: "POST", body: JSON.stringify(body) });
  async function perform(action: string, mode?: Mode, target?: string) {
    const data = live.current;
    if (!data || !view || saving.current || conflict || offline || pending) return;
    if (!validSource(data.source, browser)) {
      notify("Keep the original file set, 24 KiB total and 2,048 input characters.");
      return;
    }
    saving.current = true;
    lock(true);
    notify("");
    reading.current++;
    try {
      let expected = view.version;
      if (expected === null || !same(view.source, data.source)) {
        const response = await post({
          action: "save",
          op: crypto.randomUUID(),
          source: data.source,
          expected,
        });
        expected = response.version;
        keep({ ...live.current!, expected });
        set({ ...view, version: expected, source: data.source });
      }
      if (action === "save") return;
      const op = crypto.randomUUID();
      if (action === "start") keep({ ...live.current!, pending: op });
      await post({ action, expected, op, target, source: data.source, mode, assisted: help });
      await refresh();
    } catch (e) {
      notify(
        e instanceof ApiError ? e.message : "Unable to confirm. Check history before retrying.",
      );
      await refresh();
    } finally {
      saving.current = false;
      lock(false);
    }
  }
  useEffect(() => {
    if (!dirty || conflict || pending || busy || offline || message) return;
    const timer = setTimeout(() => void perform("save"), 1100);
    return () => clearTimeout(timer);
  }, [local, view, offline, busy, message]);
  const source = local?.source;
  function edit(next: Source, checkpoint = false) {
    if (!local) return;
    keep({
      ...live.current!,
      source: next,
      undo: checkpoint ? live.current!.source : live.current!.undo,
    });
    if (checkpoint) {
      choose(isBoot(id) ? "api/Api.java" : mainFile);
      reset((x) => x + 1);
    }
    notify("");
  }
  function files(action: string) {
    if (!source) return;
    const next = { ...source.files };
    if (action === "Delete") {
      if (!confirm("Remove " + file + "? Undo is available.")) return;
      delete next[file];
    } else {
      const path = prompt(
        browser ? "File name, for example Card.tsx" : "Java path, for example shop/Order.java",
        action === "Rename" ? file : "",
      );
      if (!path) return;
      if (!(browser ? webPath(path) : validPath(path)) || Object.hasOwn(next, path)) {
        notify(
          browser
            ? "Use a new .ts, .tsx, .js, .jsx, .html or .css file name."
            : "Use a new, relative .java path with simple package names.",
        );
        return;
      }
      next[path] = action === "Rename" ? next[file] : "";
      if (action === "Rename") delete next[file];
      if (!validSource({ ...source, files: next }, browser)) {
        notify("Check file count, names and size.");
        return;
      }
      edit({ ...source, files: next }, true);
      choose(path);
      return;
    }
    edit({ ...source, files: next }, true);
  }
  const last = view?.history[0],
    result = last?.result;
  const errorLine = result?.stderr?.match(
    /(?:^|\n)(?:\.\/)?([a-zA-Z0-9_/-]+\.(?:java|[jt]sx?)):(\d+):/,
  );
  const active = file && source && Object.hasOwn(source.files, file) ? file : mainFile;
  const blocked = !!(busy || offline || conflict || pending || !view?.ready);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="code-title"
      className="java-work"
      onCancel={(e) => {
        e.preventDefault();
        if (dialog.current?.querySelector(".cm-focused"))
          dialog.current.querySelector("button")?.focus();
        else close();
      }}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          if (!blocked) void perform("start", e.shiftKey ? "submit" : "run");
        }
      }}
    >
      <header>
        <div>
          <small>
            {browser
              ? id.endsWith("-checks")
                ? "COMPONENT TESTS"
                : "REACT · TYPESCRIPT"
              : view?.requests
                ? "SPRING BOOT · JAVA 21"
                : view?.persistence
                  ? "HIBERNATE · JAVA 21"
                  : "JAVA 21"}{" "}
            · {view?.ready && !offline ? "READY" : "EDITOR"}
          </small>
          <h2 id="code-title">{view?.title ?? "Coding workspace"}</h2>
        </div>
        <button onClick={close}>Return to lesson</button>
      </header>
      {message && (
        <p role="alert">
          {message}{" "}
          <button
            onClick={() => {
              notify("");
              void refresh();
            }}
          >
            Refresh
          </button>
        </p>
      )}
      {view?.checking && <p data-checking="" role="status">Checking execution… You can edit now.</p>}
      {view && !view.checking && !view.ready && (
        <p role="status">
          {advancedTask(id) && "Check the extended Spring image. "}Execution unavailable. Start
          Docker Desktop and check the local setup in{" "}
          {browser
            ? "docs/frontend-execution.md"
            : view?.requests
              ? "docs/spring-execution.md"
              : view?.persistence
                ? "docs/hibernate-execution.md"
                : "docs/java-execution.md"}
          . You can keep editing.{" "}
          <button disabled={offline} onClick={() => void refresh()}>
            Retry connection
          </button>
        </p>
      )}
      {view && local && source ? (
        <>
        <button type="button" className="jump-editor" onClick={event=>{
            const editor=event.currentTarget.parentElement?.querySelector<HTMLElement>(".cm-content");
            editor?.focus();
            editor?.scrollIntoView({block:"center"});
          }}>Jump to editor ↓</button>
          <div className="code-grid">
          <aside>
            <details open>
              <summary>Requirements</summary>
              {view.brief.split(" Change request · ").map((text, index) => (
                <p key={index} className="lab-brief">
                  {index > 0 && <strong>Change request · </strong>}
                  {text}
                </p>
              ))}
              {isGuidedBrowser(id) && !view.restricted && (
                <div>
                  {view.repair ? (
                    <button disabled={blocked} onClick={() => edit(view.repair!, true)}>
                      Load faulty example
                    </button>
                  ) : (
                    <button disabled={blocked} onClick={() => void perform("hint")}>
                      Unlock guided repair
                    </button>
                  )}
                  <small>
                    Start independently or unlock a faulty example. Unlocking counts as help.
                  </small>
                </div>
              )}
              <p>{view.format}</p>
              {view.sample[0] && <>
              <strong>
                {browser
                  ? "Public interaction"
                  : view.requests
                    ? "Example request"
                    : "Sample input"}
              </strong>
              {browser ? <p>{view.sample[0]}</p> : <pre tabIndex={0}>{view.sample[0]}</pre>}
              </>}
              {!browser && (
                <>
                  <strong>Expected output</strong>
                  <pre tabIndex={0}>{view.sample[1]}</pre>
                </>
              )}
              <small>
                {browser
                  ? "Use the visible labels in the brief. "
                  : view.requests
                    ? "JSON object keys can be in any order. Test owner is a synthetic identity."
                    : "Exact line order and spaces. One trailing newline is ignored."}{" "}
                Submission includes protected tests. Runtime behavior is checked, design quality
                requires review.
              </small>
            </details>
            {advancedTask(id) && (
              <details>
                <summary>Investigate a failure</summary>
                <p>
                  Describe the symptom. Compare the first unexpected response with the committed
                  rows and any peer observations. Record a hypothesis before changing code.
                </p>
                <p>
                  Change one condition, replay the same input and identify the root cause. Run the
                  repair against protected cases. Add a regression test in Checks.java and explain
                  how the team would detect recurrence.
                </p>
                <small>
                  Response data and application logs come from your code. The gateway measures
                  elapsed time and reads database and peer state separately.
                </small>
              </details>
            )}
            {view.persistence && (
              <details>
                <summary>Relationships and seed data</summary>
                <p>{view.persistence.diagram}</p>
                <pre tabIndex={0}>{view.persistence.schema}</pre>
                <p>
                  {view.requests
                    ? "Predict the HTTP status and committed changes before sending. In api/Checks.java, inject MockMvc, Entries or JdbcTemplate to verify the response and database independently."
                    : "Predict which changes flush, what commits and how many reads you expect. Use Checks.java to test a second session. Judge.factory and Judge.pool are available during JUnit tests."}
                </p>
              </details>
            )}
            {view.example && (
              <details>
                <summary>Build from scratch</summary>
                <p>
                  Write your own nested types in Main. Keep the calls in this example working. Reset
                  under Files restores the faulty version. Both paths count as guided practice.
                </p>
                <pre>{view.example}</pre>
                <button
                  disabled={blocked}
                  onClick={() => {
                    if (
                      confirm("Replace Main.java with an empty class? You can undo under Files.")
                    ) {
                      edit(
                        {
                          ...source,
                          files: {
                            ...source.files,
                            "Main.java":
                              "import java.util.*;\nimport java.util.function.*;\nclass Main {\n  \n}\n",
                          },
                        },
                        true,
                      );
                      choose(isBoot(id) ? "api/Api.java" : mainFile);
                    }
                  }}
                >
                  Start with empty Main
                </button>
              </details>
            )}
            {view.until && (
              <p>
                Interview deadline · {new Date(view.until).toLocaleTimeString()}. Submit before time
                expires. Return to Interview Lab to lock the report.
              </p>
            )}
            {view.rubric && (
              <details>
                <summary>Design and defense</summary>
                <ol>
                  <li>
                    Clarify valid inputs and who owns each transition. Draw entity, service and
                    collaborator relationships.
                  </li>
                  <li>
                    Trace one success and a rejected retry. Add a regression assertion before
                    writing the fix.
                  </li>
                  <li>
                    Keep the public contract small. Explain the simplest alternative and when an
                    abstraction pays off.
                  </li>
                </ol>
                <p>
                  Review responsibility separation, cohesion, coupling, readable names, test seams,
                  extensibility and synchronization. For each, cite a method or mark a gap. What
                  fails across two replicas? Explain the customer impact in plain English.
                </p>
                <p>
                  Self-review only. Pehle invariant batao, phir failure ka example aur fix samjhao.
                </p>
              </details>
            )}
            {view.base && (
              <details>
                <summary>Before the change</summary>
                {Object.entries(view.base.files).map(([name, body]) => (
                  <pre key={name}>
                    {name}
                    {"\n"}
                    {body}
                  </pre>
                ))}
              </details>
            )}
            {!view.restricted && (
              <details>
                <summary>Help and reference</summary>
                <p>Opening help marks future submissions for this exercise as assisted.</p>
                {view.hints.map((h) => (
                  <p key={h}>{h}</p>
                ))}
                {view.hints.length < 2 && (
                  <button disabled={blocked} onClick={() => void perform("hint")}>
                    Reveal hint
                  </button>
                )}
                {view.reference ? (
                  Object.entries(view.reference).map(([name, text]) => (
                    <pre key={name}>
                      {name}
                      {"\n"}
                      {text}
                    </pre>
                  ))
                ) : view.canReview ? (
                  <button disabled={blocked} onClick={() => void perform("reference")}>
                    Review solution
                  </button>
                ) : (
                  <p>
                    {view.until
                      ? "Finish the interview to review."
                      : (view.follow ?? "Submit a compiling attempt to unlock review.")}
                  </p>
                )}
              </details>
            )}
          </aside>
          <section>
            {conflict && (
              <div role="alert">
                <p>Another saved version exists. Compare before choosing.</p>
                <pre>{JSON.stringify(view.source, null, 2)}</pre>
                <button
                  onClick={() => keep({ ...local, expected: view.version, undo: view.source })}
                >
                  Keep my code for saving
                </button>
                <button
                  onClick={() => {
                    keep({ expected: view.version, source: view.source, undo: source });
                    choose(isBoot(id) ? "api/Api.java" : mainFile);
                    reset((n) => n + 1);
                  }}
                >
                  Use saved copy
                </button>
              </div>
            )}

            {(id==="ui-intake"||id==="ui-routing")&&<details><summary>Runbook and integration tests</summary>
              <p>Use Checks.json for expected values. Runbook.md needs Setup, Architecture, API, Health, Limitations, Incident, Rollback and Customer. Write one line per heading, for example “Health — Check ticket reads before reconnecting agents.” Submit the release again after editing.</p></details>}
            {connected(id)&&id!=="ui-intake"&&id!=="ui-routing"&&<details open={Object.hasOwn(source.files,"Api.java")}>
              <summary>Connected delivery · {Object.hasOwn(source.files,"Api.java")?"your Spring service":"supplied service"}</summary>
              <p>Keep your current React files. Add your own Java under package api. Submit runs both layers against disposable PostgreSQL. Compile checks the browser only. History keeps submitted versions for comparison and restore.</p>
              <p>Implement Api, a JPA Entry and Entries repository. The supplied table entries has id (string primary key), owner (string), amount and revision (integers), active (boolean). At startup use Migration.java to create delivery.reconciliation with an id text primary key and backfill existing IDs. The service starts with Hibernate schema validation. Use a Spring initialization callback for your migration. Document verification, compatibility, support owner and rollback in Runbook.md.</p>
              {["ui-ledger","ui-overlap"].includes(id)?<p>Use servlet sessions scoped to team-a. Sort active entries by ID and page one row at a time. Reject anonymous reads with 401. Create R1, then update only the expected revision.</p>:<p>Require Authorization Bearer practice-team-a or return 401. GET /api/stock returns stock and revision for A. POST accepts n, v and key R1. Persist one events row with id R1 and kind units followed by the quantity. Return 409 for stale versions, 201 on commit, 200 on identical replay and 422 for insufficient stock. Advance revision once.</p>}
              {Object.hasOwn(source.files,"Api.java")&&id!=="ui-overlap"&&<details><summary>Write integration assertions</summary>
                <p>Add Checks.json under Files. Supply a JSON object with expected values for the public run. Include rendered, created and revision. For receipts include expired and amount. For stock include stock, events and replay. Add rollback on the safety change or compatible on lost acknowledgment. Submit compares your expectations with live results and altered observations.</p>
                <code>{'{"rendered":true}'}</code></details>}
              {!deliveryPaths.every(f=>Object.hasOwn(source.files,f))&&<button onClick={()=>{
                const next={...source.files}
                for(const path of deliveryPaths)next[path]??=path==="Runbook.md"?"# Delivery notes\n":"package api;\n"
                if(!validSource({...source,files:next},true))return notify("Keep three client files and leave space in the 24 KiB notebook.")
                edit({...source,files:next},true);choose("Api.java")
              }}>Add project files</button>}
            </details>}
            <div className="code-actions">
              <select
                aria-label={browser ? "Active browser file" : "Active Java file"}
                value={active}
                onChange={(e) => choose(e.target.value)}
              >
                {Object.keys(source.files).map((f) => (
                  <option key={f} value={f}>
                    {f}
                    {view.rubric
                      ? f.endsWith("/Checks.java")
                        ? " · tests"
                        : view.starter.files[f] === source.files[f]
                          ? " · starter"
                          : " · yours"
                      : ""}
                  </option>
                ))}
              </select>
              <details>
                <summary>Files</summary>
                {["New", "Rename", "Delete"].map((a) => (
                  <button
                    key={a}
                    disabled={
                      a !== "New" &&
                      (file === mainFile || file === "index.html" || file === "Solution.tsx")
                    }
                    onClick={() => files(a)}
                  >
                    {a}
                  </button>
                ))}
                <button
                  onClick={() => {
                    if (confirm("Replace all files and input with the starter?"))
                      edit(view.starter, true);
                  }}
                >
                  Reset
                </button>
                {local.undo && (
                  <button onClick={() => edit(local.undo!, true)}>Undo replacement</button>
                )}
              </details>
              <small role="status">
                {offline
                  ? "Offline · local draft"
                  : dirty
                    ? "Local changes"
                    : view.version
                      ? "Saved"
                      : view.base
                        ? "Copied from accepted submission"
                        : "Starter"}
              </small>
            </div>
            <Editor
              key={generation + active}
              jump={jump?.file === active ? jump : undefined}
              file={active}
              value={source.files[active]}
              change={(text) => {
                const current = live.current!.source;
                edit({ ...current, files: { ...current.files, [active]: text } });
              }}
            />
            <small id="java-keys">
              Esc then Tab leaves editor · Ctrl/⌘ + Enter runs sample or request · add Shift to
              submit · Ctrl/⌘ + Alt + I indents selection
            </small>
            {browser ? (
              <Preview
                key={generation + (pending ?? "")}
                url={url}
                source={source}
                version={view.version}
                disabled={blocked || !!dirty}
              />
            ) : (
              <details>
                <summary>{view.persistence ? "Integration tests" : "Custom input"}</summary>
                {view.persistence ? (
                  <p>
                    Edit Checks.java to test your solution on a fresh sample database. Your tests
                    are for practice.
                    {view.requests &&
                      " Edited MVC, quote, validation, error and transaction tests also run against the public repair starter. A difference may indicate a test setup issue."}
                  </p>
                ) : (
                  <textarea
                    aria-label="Standard input"
                    maxLength={2048}
                    value={source.input}
                    onChange={(e) => edit({ ...source, input: e.target.value })}
                  />
                )}
                <button disabled={blocked} onClick={() => void perform("start", "custom")}>
                  {view.persistence ? "Run JUnit" : "Run custom input"}
                </button>
              </details>
            )}
            {view.requests && (
              <ApiClient
                view={view}
                input={source.input}
                change={(input) => edit({ ...source, input })}
              />
            )}
            <div className="code-actions">
              <button disabled={blocked} onClick={() => void perform("start", "compile")}>
                Compile
              </button>
              <button disabled={blocked} onClick={() => void perform("start", "run")}>
                {browser && id.endsWith("-checks")
                  ? "Run my tests"
                  : browser
                    ? "Test interactions"
                    : view.requests
                      ? "Send request"
                      : "Run sample"}
              </button>
              {pending ? (
                <button
                  disabled={offline}
                  onClick={() =>
                    void post({ action: "stop", op: pending })
                      .then(() => refresh())
                      .catch(() => notify("Check run status."))
                  }
                >
                  Stop
                </button>
              ) : (
                <button
                  className="submit-code"
                  disabled={blocked}
                  onClick={() => void perform("start", "submit")}
                >
                  Submit
                </button>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={help || !!view.hints.length || view.history.some((a) => a.assisted)}
                  disabled={!!view.hints.length || view.history.some((a) => a.assisted) || blocked}
                  onChange={(e) => assist(e.target.checked)}
                />{" "}
                Used help
              </label>
            </div>
            <div aria-live="polite">
              {pending
                ? view.phase === "running"
                  ? "Running…"
                  : "Queued…"
                : result &&
                  last && (
                    <details open>
                      <summary>
                        {labels[result.status]} · {result.ms ?? 0} ms
                      </summary>
                      <p>
                        {same(source, last.source) ? "Current source" : "Earlier source"} ·{" "}
                        {last.mode} · {last.assisted ? "Assisted" : "No help reported"}
                      </p>
                      {result.stdout !== undefined && (
                        <pre tabIndex={0}>{result.stdout || "(empty output)"}</pre>
                      )}
                      {last.withinTime !== undefined && (
                        <p>{last.withinTime ? "Within interview time" : "After deadline"}</p>
                      )}
                      {result.trace && (
                        <details>
                          <summary>
                            {browser
                              ? "Request log"
                              : checkoutSeeds.includes(id.slice(4))
                                ? "Order timeline and SQL"
                                : "Inspect SQL"}{" "}
                            {!browser && "· " + result.trace.split(" · ")[0]}
                          </summary>
                          <p>
                            {browser
                              ? "Recorded in the isolated browser."
                              : view.requests
                                ? "Measured per request. SQL is grouped by statement. The first call includes application startup transactions."
                                : "PostgreSQL statement totals for this sample, grouped by query shape. Counts include session setup transactions. Check row multiplication and consistency too."}
                          </p>
                          {!browser && result.trace.includes("\nOrder timeline\n") ? (
                            <OrderTrace trace={result.trace} />
                          ) : (
                            <pre tabIndex={0}>{result.trace}</pre>
                          )}
                          {view.history.slice(1).find((a) => a.result.trace) && (
                            <details>
                              <summary>Compare previous sample</summary>
                              <pre tabIndex={0}>
                                {view.history.slice(1).find((a) => a.result.trace)?.result.trace}
                              </pre>
                            </details>
                          )}
                        </details>
                      )}
                      {result.group && <p>Behavior · {result.group}</p>}
                      {errorLine &&
                        same(source, last.source) &&
                        Object.hasOwn(source.files, errorLine[1]) && (
                          <button
                            onClick={() => {
                              choose(errorLine[1]);
                              jumpTo({ file: errorLine[1], line: Number(errorLine[2]) });
                            }}
                          >
                            Go to {errorLine[1]} line {errorLine[2]}
                          </button>
                        )}
                      {result.stderr &&
                        (view.requests && result.trace ? (
                          <details>
                            <summary>Application logs · unverified</summary>
                            <pre tabIndex={0}>{result.stderr}</pre>
                          </details>
                        ) : (
                          <pre tabIndex={0}>{result.stderr}</pre>
                        ))}
                      {result.group === "Cache value or TTL" ? (
                        <p>
                          Request se pehle aur baad ka cache dekho. Compare the cached value and
                          expiry with the committed row.
                        </p>
                      ) : result.group === "Read budget" ? (
                        <p>
                          Har parent ke liye alag SELECT toh nahi? Compare rows and round trips
                          before choosing a join or projection.
                        </p>
                      ) : (
                        Object.hasOwn(tips, result.status) && (
                          <p>{tips[result.status as keyof typeof tips]}</p>
                        )
                      )}
                    </details>
                  )}
            </div>
            {view.review && (
              <details>
                <summary>Interview and revision</summary>
                <p>{view.review.why}</p>
                <p>{view.review.change}</p>
                <p>
                  Interview mein pehle rule samjhao, phir ek failing input trace karo. Explain the
                  invariant, the cost and how you would test the change.
                </p>
              </details>
            )}
            {view.follow && !view.next && <small>{view.follow}</small>}
            {view.due && (
              <p>Independent transfer passed · revisit {new Date(view.due).toLocaleDateString()}</p>
            )}
            {view.next && (
              <button
                disabled={!!(dirty || pending || busy || offline)}
                onClick={() => switchTo(view.next!)}
              >
                {view.next === "transfer"
                  ? "Try independent reconciliation"
                  : (view.next === "recall" || view.next === practicalTrackFor(view.next)?.delayed)
                    ? "Start delayed revision"
                    : view.next === "testkit"
                      ? "Test a defective budget"
                      : view.next.startsWith("review-") ||
                          [...operationsChains, ...browserChains].some((c) => c[2] === view.next) ||
                          ["orm-audit", "orm-missing", "web-library", "web-subscription"].includes(
                            view.next,
                          )
                        ? "Start delayed revision"
                        : "Apply changed constraints"}
              </button>
            )}
            {view.advice && <p>{view.advice}</p>}
            <details>
              <summary>Submission history · {view.history.length}</summary>
              <label>
                Show{" "}
                <select value={filter} onChange={(e) => filterBy(e.target.value)}>
                  <option value="active">Active history</option>
                  <option value="submit">Submissions</option>
                  <option value="accepted">Protected passes</option>
                  <option value="archive">Archived</option>
                  <option value="all">All runs</option>
                </select>
              </label>
              {view.history
                .filter(
                  (a) =>
                    filter === "all" ||
                    (filter === "archive"
                      ? view.archive?.includes(a.op)
                      : !view.archive?.includes(a.op) &&
                        (filter === "active" || a.mode === filter || a.result.status === filter)),
                )
                .map((a) => (
                  <details key={a.op}>
                    <summary>
                      {labels[a.result.status]} · {new Date(a.at).toLocaleString()} ·{" "}
                      {a.hash.slice(0, 8)}
                    </summary>
                    {Object.entries(a.source.files).map(([name, text]) => (
                      <div key={name}>
                        <strong>{name}</strong>
                        <div className="code-compare">
                          <pre>
                            Earlier{"\n"}
                            {text}
                          </pre>
                          <pre>
                            Current{"\n"}
                            {source.files[name] ?? "Removed"}
                          </pre>
                        </div>
                      </div>
                    ))}
                    <button
                      disabled={!!(pending || busy || offline || dirty)}
                      onClick={() => void perform("archive", undefined, a.op)}
                    >
                      {view.archive?.includes(a.op) ? "Unarchive" : "Archive"}
                    </button>
                    <button onClick={() => edit(a.source, true)}>Restore this version</button>
                  </details>
                ))}
            </details>
          </section>
        </div>
        </>
      ) : (
        !message && <p role="status">Opening files…</p>
      )}
    </dialog>
  );
}

function OrderTrace({ trace }: { trace: string }) {
  const [summary, rest] = trace.split("\nOrder timeline\n");
  const [calls, ...sql] = rest.split("\nBuild and socket readiness ");
  return (
    <>
      <ol className="order-trace">
        {calls.split("\n").map((line, i) => {
          const [path, ...parts] = line.split(" · ");
          return (
            <li key={i}>
              <strong>{path}</strong>
              <small>{parts.join(" · ")}</small>
            </li>
          );
        })}
      </ol>
      <details>
        <summary>Last request and database rows</summary>
        <pre tabIndex={0}>
          {summary}
          {"\n"}
          {sql.length ? "Build and socket readiness " + sql.join("") : ""}
        </pre>
      </details>
    </>
  );
}
