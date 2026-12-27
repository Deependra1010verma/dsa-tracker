import {browserPilots,browserChains} from "../../api/browser/catalog";
import { uiTasks } from "../../api/learning/uiTasks";
import { withDetour } from "../continuation";
export const guidance: Record<string, string[]> = {
  "frontend:forms": [
    "The browser turns HTML into a DOM and applies styles before layout and paint. Start with a heading, main region, form and labeled inputs. Connect each label to its control. Use a real form so keyboard submission follows native validation. During capture events travel toward the target. During bubbling delegate at a stable ancestor, check containment and use closest. Preventing the default action does not stop propagation.",
    "Icon dabaya toh target icon ho sakta hai. Handler ka currentTarget alag hai.",
  ],
  "frontend:responsive": [
    "After origin, importance and layers, compare specificity then source order. The box model has content, padding, border and margin. With border-box, a 200 px width includes padding and border, so 12 px padding and 2 px border on each side leave 172 px of content. Use Flexbox for a toolbar that distributes space along one axis. Use Grid for panels that align in two dimensions. Allow shrinking with min-width zero and test real long content at zoom.",
    "Grid ki column flexible hai par child ka minimum size bhi check karo.",
  ],
  "frontend:focus": [
    "Name dialogs, move focus inside and restore it on close. Use a native dialog when suitable. Announce asynchronous status without stealing focus. Keep keyboard order aligned with reading order.",
    "Button hat gaya toh focus agle useful control par bhejo.",
  ],
  "frontend:closures": [
    "Start with const for a binding that is never reassigned, and let for a changing one. Arrays store ordered entries and objects group named properties. A function call gets its own local bindings inside the surrounding lexical scope. Functions retain access to bindings. Function declarations are available early, var reads undefined before assignment and let stays in the temporal dead zone. Strict equality compares object identity. A spread copies only one level.",
    "Binding constant hai, nested object freeze nahi hua.",
  ],
  "frontend:event-loop": [
    "Synchronous work finishes before promise jobs run. A long microtask chain can delay rendering. Yield large CPU work at task boundaries and measure the impact on input delay.",
    "Microtask ke andar naya microtask bhi timer se pehle chal sakta hai.",
  ],
  "frontend:promises": [
    "An async function returns a promise. Await pauses that function. Fetch normally fulfills for HTTP 404 or 500, so check response.ok before decoding. Abort with an AbortController and guard updates after awaited work using the current request or its aborted signal. Handle network, status and decoding failures separately. Debounce waits for quiet input. Throttle limits work during sustained activity. Cancel timers and check the active operation after awaits.",
    "HTTP error bhi response hai, status check karo.",
  ],
  "frontend:narrowing": [
    "Treat JSON as unknown. Check object shape, field types, integer bounds and nullability before narrowing. An interface describes allowed access to checked values. It does not validate a payload.",
    "Type likhne se server ka galat data theek nahi hota.",
  ],
  "frontend:unions": [
    "Use discriminated unions for idle, loading, success and failure. A generic Page<T> preserves item type. Pick restricts an update surface, Partial makes properties optional and Readonly is shallow. Keep runtime checks at the boundary.",
    "Har state ke liye valid fields alag rakho.",
  ],
  "frontend:rendering": [
    "The browser resolves styles, layout, paint and compositing as needed. Group geometry reads before writes. A transform may avoid layout but still costs rendering work. Verify in a performance recording.",
    "Read aur write ko baar baar mix karoge toh layout repeat ho sakta hai.",
  ],
  "frontend:http-cache": [
    "Separate HTTP validator reuse from server-state caches. Include owner, filters, page and sort in keys. Invalidate affected lists after mutation. A refetch error should preserve visibly stale useful data when safe.",
    "Tenant badle toh purani list ko naya result mat samjho.",
  ],
  "frontend:storage": [
    "Scope drafts by account and schema version. Browser storage can fail and is readable by same-origin scripts. Clear sensitive state on logout. Use IndexedDB for larger structured records and explicit synchronization for devices.",
    "Local draft ko server save mat bolo.",
  ],
  "frontend:state": [
    "A React component is a function that describes UI from props and its state. Props describe what the parent supplies. Keep derived labels and totals in render. State stores information that must survive a render, and the render reads a snapshot. An event queues replacements or updater functions. Reconcile the resulting tree before committing DOM changes. Copy every modified level to preserve older snapshots.",
    "Queue mein pehle replacement aur phir updater apply hota hai.",
  ],
  "frontend:effects": [
    "An effect synchronizes an external resource. Include reactive dependencies. Return cleanup for listeners, intervals and in-flight work. Development Strict Mode can rehearse setup and cleanup. Module-level singletons may keep old listeners and detached nodes alive.",
    "Room badalne par purana listener hatao warna dono messages aayenge.",
  ],
  "frontend:keys": [
    "Reconciliation matches type and position with sibling keys. Use stable entity identity, especially with insertions. Changing a key deliberately resets a form when ownership changes.",
    "Row ki identity data se lo, uski current position se nahi.",
  ],
  "frontend:architecture": [
    "Keep drafts local, share a reducer for related transitions and put navigable filters in the URL. Split contexts by update rate. Use useSyncExternalStore for a store with stable snapshots. ES modules expose live bindings and execute once per module instance.",
    "Sab state global karoge toh unrelated screens bhi update honge.",
  ],
  "frontend:races": [
    "Tie result ownership to request scope. Clear pending timers, abort transport when possible and ignore obsolete results. Disable duplicate mutations and handle unknown outcomes by reconciliation.",
    "Purani response ki ownership check karo phir UI update karo.",
  ],
  "frontend:next-rendering": [
    "Server rendering builds HTML for a request. Static generation can reuse prerendered output. Hydration attaches interactivity to matching HTML. For a clock render a stable initial value then localize after mount.",
    "Pehla client render server markup se match hona chahiye.",
  ],
  "frontend:next-cache": [
    "In Next.js 16 App Router with Cache Components off, choose server fetch reuse explicitly. Distinguish cached data, route output and client segments. Test a fresh request and client navigation separately after revalidation.",
    "Browser cache clear karne se server ka stored result nahi badalta.",
  ],
  "frontend:next-routing": [
    "Keep secret reads and data loading on the server. Place browser APIs behind a client boundary and pass serializable props. Use a route loading boundary to stream slower segments. Lazy-load optional interactive tooling and test direct reloads.",
    "Shared layout reh sakta hai, nayi ID par draft reset decide karo.",
  ],
  "frontend:performance": [
    "Measure input delay, handler cost and presentation delay. Compare React commits with browser tasks. Cache expensive work only after profiling. Large lists may need windowing rather than more memoization.",
    "Pehle profile karo, phir expensive render ka reason fix karo.",
  ],
  "frontend:security": [
    "Keep rendering text separate from interpreting markup. For session mutations send the required CSRF token. Distinguish expired authentication from insufficient access and keep secrets outside client bundles.",
    "Button hide karna permission check nahi hai.",
  ],
  "frontend:testing": [
    "Use accessible names and actual keyboard interactions. Control pending promises and reversed completion. Run a separate integration against the real controller and disposable data. A mock can only verify the assumptions it encodes.",
    "Pending state ko rok kar test karo, sirf final result mat dekho.",
  ],
  "frontend:api-recovery": [
    "Use a stable business reference for receipt creation. Distinguish 201 creation, 200 replay and 409 mismatched input. Preserve review text on conflict, fetch the current ETag and require an explicit decision. A timeout leaves the result unknown.",
    "Conflict mein apna draft aur server ki copy dono dikhao.",
  ],
  "frontend:debugging": [
    "Class methods usually live on the prototype. Property lookup walks the prototype chain. A detached strict method lacks its receiver. Use a wrapper or bind once and retain the same callback for removal. Check for leaked listeners after navigation.",
    "Method alag pass karoge toh receiver kho sakta hai. Cleanup ke liye wahi callback chahiye.",
  ],
};
function Receipt() {
  return (
    <details>
      <summary>Connect the React receipt client</summary>
      <ol>
        <li>
          Start from the <a href="#career/projects/receipts">receipt service roadmap</a>. Trace the
          session and CSRF token from sign-in to POST.
        </li>
        <li>
          Open the connected client in the final receipt milestone. Sign in, page through owned rows and expire the session. Recover a stock conflict before replaying the same request key.
        </li>
        <li>
          Change the search while waiting. Verify only the newest result appears. Then use two
          sessions for the same owner to edit one review. Keep the rejected draft and compare the
          latest version before resubmitting.
        </li>
      </ol>
      <p>
        The learner browser connects to local Spring and PostgreSQL through an exercise-only gateway. The sign-in identity is synthetic. Record
        your own observations in Project Studio.
      </p>
    </details>
  );
}
export function Library() {
  return (
    <details>
      <summary>Machine coding · 14 challenges</summary>
      <p>
        Open a challenge to predict a failure, run the browser lab and repair it. Keep written reasoning separate from executed tests.
      </p>
      {["Layout and input", "State and identity", "Async and performance"].map((name, i) => (
        <details key={name}>
          <summary>{name}</summary>
          <ol start={[1, 5, 10][i]}>
            {uiTasks.slice([0, 4, 9][i], [4, 9, 14][i]).map((t) => (
              <li key={t.id}>
                <a href={"#learn/topic/" + t.topic + "/ui-" + t.seed + "-write"}>{t.title}</a>
              </li>
            ))}
          </ol>
        </details>
      ))}
      <Receipt />
    </details>
  );
}
export function Guide({ topic }: { topic: string }) {
  const lesson = guidance[topic],
    lab = uiTasks.find((t) => t.topic === topic),
    practice=browserPilots.filter(([id,subject])=>subject===topic&&!browserChains.some(chain=>chain[1]===id||chain[2]===id)&&id!=="ui-"+lab?.seed);
  return lesson ? (
    <>
      <details>
        <summary>Explain this in an interview</summary>
        <p>{lesson[0]}</p>
        <p lang="hi-Latn">{lesson[1]}</p>
      </details>
      {lab && (
        <p>
          <a href={withDetour("#learn/topic/" + topic + "/ui-" + lab.seed + "-write")}>
            {lab.title} →
          </a>
        </p>
      )}
      {practice.length>0 && <details>
        <summary>Practice in the browser</summary>
        <p>{topic==="frontend:testing"?"Write a test plan that passes the working component and catches every fault.":topic==="frontend:performance"?"Measure four edits and a refresh. Keep all rows while reducing render calls.":topic.startsWith("frontend:next-")?"Trace where server markup ends and client work begins. Verify navigation and recovery in the browser.":"Predict a failure, reproduce it, then submit a repair and check the protected result."}</p>
        <ul>{practice.map(([id,,question,title])=><li key={id}><a href={"#practice?id="+encodeURIComponent(question)+"&exercise="+id}>{title}</a></li>)}</ul>
      </details>}
      {topic === "frontend:testing" && <details><summary>Write a regression test before repairing the component</summary>
        <p>Find Reviewed by role. Click it once, verify the pressed and disabled states before the promise resolves, then reject the save. Assert the rollback and retry. A final screenshot alone misses a duplicate request or a stale pending state.</p>
        <a href={withDetour("#learn/topic/frontend:races/ui-races-debug")}>Reproduce a rejected save</a>
      </details>}
      {topic === "frontend:api-recovery" && <Receipt />}
    </>
  ) : null;
}
