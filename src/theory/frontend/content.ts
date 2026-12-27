import type { Diagram } from "../film/StoryDiagram";

type FrontendLesson = {
  id: string;
  title: string;
  objective: string;
  why: string;
  tradeoff: string;
  mistake: string;
  interview: string;
  prerequisites: string[];
  sources: [string, string][];
  diagram: Diagram;
};

export const frontendConcepts = [
  {
    id: "frontend:forms",
    title: "Semantic HTML and forms",
    objective:
      "Trace keyboard submission, labels, native constraints and server validation",
    why: "A native form owns submission for its submit button and eligible implicit Enter presses.",
    tradeoff:
      "Native controls provide default behavior. Use custom controls only when their additional interaction is necessary.",
    mistake: "A click handler on a styled div misses native submit behavior.",
    interview:
      "Which path submits the loan when the borrower never uses a pointer?",
    prerequisites: [],
    sources: [
      [
        "Reference",
        "https://html.spec.whatwg.org/multipage/form-control-infrastructure.html",
      ],
    ],
    diagram: {
      labels: ["Keyboard", "Form", "Server"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Preserve the quantity and report the rejection through a visible, programmatically associated message.",
    },
  },
  {
    id: "frontend:responsive",
    title: "Responsive Grid and intrinsic sizing",
    objective: "Use intrinsic sizes and breakpoints to keep forms readable",
    why: "Grid tracks can keep an automatic minimum large enough for the content.",
    tradeoff:
      "A zero minimum allows a track to shrink. Wrap long values and switch to one column when fields become cramped.",
    mistake:
      "Viewport width alone does not determine the width of an embedded form.",
    interview:
      "Why does a form overflow even after both columns use fractions?",
    prerequisites: ["frontend:forms"],
    sources: [
      ["Reference", "https://developer.mozilla.org/en-US/docs/Web/CSS/minmax"],
    ],
    diagram: {
      labels: ["Container px", "Content px", "Overflow px"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Resize the actual container and test zoom. Preserve a meaningful DOM order when rearranging visual tracks.",
    },
  },
  {
    id: "frontend:focus",
    title: "Accessible focus and status",
    objective:
      "Manage logical focus, accessible names and asynchronous feedback",
    why: "A dialog opening changes the user's working context and requires a meaningful focus destination.",
    tradeoff:
      "Use live status for asynchronous outcomes. Move focus for a context change or when error recovery needs it.",
    mistake:
      "Styling a focused element or showing an error visually alone does not expose the same information to every user.",
    interview: "Where does focus go when the dialog opens and closes?",
    prerequisites: ["frontend:forms"],
    sources: [
      ["Reference", "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/"],
    ],
    diagram: {
      labels: ["Trigger", "Dialog", "Keyboard"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Check focus with keyboard alone, including when the original row has been deleted.",
    },
  },
  {
    id: "frontend:closures",
    title: "JavaScript closures and references",
    objective: "Distinguish captured bindings and captured object identity",
    why: "A closure reads bindings from its lexical environment when its body runs.",
    tradeoff:
      "Capture a stable ID for a delayed operation. A live binding is useful when the task deliberately uses the latest value.",
    mistake: "Capturing a reference does not clone the object it points to.",
    interview: "Which value does a callback see when it finally runs?",
    prerequisites: [],
    sources: [
      [
        "Reference",
        "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures",
      ],
    ],
    diagram: {
      labels: ["Handler", "Binding", "Result"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Check which record receives the write. The visible selection and operation identity may legitimately differ.",
    },
  },
  {
    id: "frontend:event-loop",
    title: "Event loop and asynchronous ordering",
    objective: "Predict tasks, microtasks and rendering opportunities",
    why: "A browser drains microtasks at checkpoints after the current stack unwinds.",
    tradeoff:
      "Keep microtask chains bounded. Ordinary tasks can yield opportunities for input and rendering.",
    mistake:
      "A zero-delay timer does not run immediately, and await does not create a worker thread.",
    interview:
      "Why can a zero-delay timer run after a long chain of callbacks?",
    prerequisites: ["frontend:closures"],
    sources: [
      [
        "Reference",
        "https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide",
      ],
    ],
    diagram: {
      labels: ["Task steps", "Microtasks", "Timer tasks"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "There can be a rendering opportunity between tasks. A particular frame is not guaranteed after every timer.",
    },
  },
  {
    id: "frontend:promises",
    title: "Promises and cancellation",
    objective:
      "Reason about combined results, cancellation and late side effects",
    why: "Promise.all rejects when an input rejects. It does not cancel its sibling operations.",
    tradeoff:
      "Use abort-aware work for cancellation and verify whether a remote write committed.",
    mistake: "Rejecting a wrapper promise does not reverse an earlier effect.",
    interview:
      "Can a rejected combined request prove that its sibling stopped?",
    prerequisites: ["frontend:event-loop"],
    sources: [
      [
        "Reference",
        "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all",
      ],
    ],
    diagram: {
      labels: ["Caller", "Promise A", "Promise B"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Use operation identity to reconcile uncertain writes. For independent reads consider showing partial results explicitly.",
    },
  },
  {
    id: "frontend:narrowing",
    title: "TypeScript narrowing and runtime validation",
    objective: "Validate unknown values and narrow them before use",
    why: "A static assertion changes the compiler's view. A runtime guard establishes a property of the incoming value.",
    tradeoff:
      "Validate once at the boundary and keep downstream functions typed in terms of the resulting contract.",
    mistake: "An as expression neither converts nor checks data.",
    interview: "Where does TypeScript learn that a network value is a number?",
    prerequisites: ["frontend:closures"],
    sources: [
      [
        "Reference",
        "https://www.typescriptlang.org/docs/handbook/2/narrowing.html",
      ],
    ],
    diagram: {
      labels: ["Payload", "Runtime check", "Typed code"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "A changed backend response now fails where it enters. The UI need not debug a strange number many components later.",
    },
  },
  {
    id: "frontend:unions",
    title: "TypeScript state unions and generics",
    objective: "Represent legal alternatives and verify exhaustive consumers",
    why: "A discriminant ties each state to the fields it guarantees.",
    tradeoff:
      "Use a generic result when the status contract is shared and preserve domain-specific failure information.",
    mistake:
      "A type with every field optional can represent contradictory UI states.",
    interview:
      "How do result types prevent a receipt from appearing on a failed save?",
    prerequisites: ["frontend:narrowing"],
    sources: [
      [
        "Reference",
        "https://www.typescriptlang.org/docs/handbook/unions-and-intersections.html",
      ],
    ],
    diagram: {
      labels: ["Result kind", "Field present", "UI branch"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "The never assertion checks unreachable cases at compile time. JSON still requires a decoder before it qualifies as Save.",
    },
  },
  {
    id: "frontend:rendering",
    title: "Rendering and layout dependencies",
    objective: "Trace style invalidation, layout, paint and compositing",
    why: "A dirty document can require synchronous layout when code reads current geometry.",
    tradeoff:
      "Group reads and writes when the algorithm allows it, then confirm the cost in a trace.",
    mistake: "Changing a style does not force every later stage immediately.",
    interview: "Why does a geometry read make an innocent update expensive?",
    prerequisites: ["frontend:event-loop"],
    sources: [
      [
        "Reference",
        "https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work",
      ],
    ],
    diagram: {
      labels: ["DOM", "Geometry", "Pixels"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Compare actual traces. Paint cost and compositor behavior depend on properties, browser and layer choices.",
    },
  },
  {
    id: "frontend:http-cache",
    title: "Browser requests and HTTP caching",
    objective:
      "Distinguish fresh reuse, conditional requests and error handling",
    why: "A fresh cached body can satisfy a request without contacting the origin. A stale one can be validated using its ETag.",
    tradeoff:
      "A validation round trip saves response bytes when unchanged. Scope sensitive responses independently of freshness.",
    mistake: "A resolved fetch promise can carry an HTTP error status.",
    interview: "Why can an HTTP response reuse bytes after making a request?",
    prerequisites: ["net:http-cache"],
    sources: [
      [
        "Reference",
        "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching",
      ],
    ],
    diagram: {
      labels: ["Browser cache", "Origin", "Body"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "If content changed, use the new body and validator. A failing HTTP status requires its own check before decoding a success body.",
    },
  },
  {
    id: "frontend:storage",
    title: "Browser storage and ownership",
    objective: "Choose memory, session or origin storage and scope drafts",
    why: "Web Storage has origin boundaries. sessionStorage additionally belongs to a top-level browsing context.",
    tradeoff:
      "Scope draft records by account and entity. Persist only the minimum useful fields and clear according to policy.",
    mistake:
      "Origin access does not grant ownership of every learner record on a shared browser.",
    interview:
      "Which draft survives a reload, and which may appear in another tab?",
    prerequisites: ["frontend:forms"],
    sources: [
      [
        "Reference",
        "https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API",
      ],
    ],
    diagram: {
      labels: ["Origin", "Tab", "Storage"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "A recoverable draft is not a committed save. Compare the expected server revision before sending a pending edit.",
    },
  },
  {
    id: "frontend:state",
    title: "React state snapshots and batching",
    objective: "Predict update queue results and derived state",
    why: "A render's handlers close over its state snapshot. Functional updates receive the next queued base.",
    tradeoff:
      "Use functional updates when new state depends on previous queued state. Compute derived fields when rendering.",
    mistake: "Two setters reading one old snapshot are not two increments.",
    interview: "Why does clicking Add Two count only once?",
    prerequisites: ["frontend:closures"],
    sources: [
      [
        "Reference",
        "https://react.dev/learn/queueing-a-series-of-state-updates",
      ],
    ],
    diagram: {
      labels: ["Queued updates", "Snapshot", "Next count"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Render the label from count. Storing another synchronized count invites drift.",
    },
  },
  {
    id: "frontend:effects",
    title: "React effects and cleanup",
    objective:
      "Synchronize subscriptions with dependencies and clean up old resources",
    why: "Effects synchronize a committed UI with external resources. Dependency changes run cleanup for the previous setup before the new setup.",
    tradeoff:
      "Use cleanup for subscriptions and timers. Keep pure computations in render and user actions in handlers.",
    mistake:
      "An empty dependency list does not update a subscription when the room prop changes.",
    interview: "When does a room subscription stop listening to the old room?",
    prerequisites: ["frontend:state"],
    sources: [
      ["Reference", "https://react.dev/learn/lifecycle-of-reactive-effects"],
    ],
    diagram: {
      labels: ["Render", "Effect", "Subscription"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Unmount releases B. In development Strict Mode can run an extra setup and cleanup cycle to detect missing cleanup.",
    },
  },
  {
    id: "frontend:keys",
    title: "React reconciliation and keys",
    objective: "Preserve state by stable identity when list order changes",
    why: "Keys let React match sibling elements over time when the component type is stable.",
    tradeoff:
      "Use record IDs for reorderable lists. Change a key deliberately to reset state for a new entity.",
    mistake:
      "An array index labels position. It does not follow the item that moved.",
    interview: "Why does a note move to another item when a row is inserted?",
    prerequisites: ["frontend:state"],
    sources: [["Reference", "https://react.dev/learn/rendering-lists"]],
    diagram: {
      labels: ["Row order", "Mounted edit", "Draft owner"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "For one reusable editor change the key to reset component state on record switches, with separate draft recovery if needed.",
    },
  },
  {
    id: "frontend:architecture",
    title: "React state ownership and URL state",
    objective: "Choose a single owner for shareable and ephemeral state",
    why: "A shareable filter can live in the URL, while local input state can represent a draft before applying it.",
    tradeoff:
      "Lift shared state to the nearest owner. Use context for appropriate distribution, without duplicating the source.",
    mistake:
      "Seeding local state from a URL once does not keep it synchronized during navigation.",
    interview: "Which source owns the filter after Back navigation?",
    prerequisites: ["frontend:state", "frontend:keys"],
    sources: [
      ["Reference", "https://react.dev/learn/sharing-state-between-components"],
    ],
    diagram: {
      labels: ["Filter control", "Table", "URL state"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "A fresh tab can interpret the same committed filter. Temporary unsaved input remains a separate contract.",
    },
  },
  {
    id: "frontend:races",
    title: "React request races and cancellation",
    objective: "Protect visible state against out-of-order responses",
    why: "The latest active request owns results for the current query. Cancellation and a sequence guard protect different boundaries.",
    tradeoff:
      "Abort old reads to save work and guard state updates with request identity as well.",
    mistake:
      "The last response to arrive may belong to the first request sent.",
    interview:
      "Which response may update the screen after a newer query starts?",
    prerequisites: ["frontend:effects", "frontend:promises"],
    sources: [["Reference", "https://react.dev/reference/react/useEffect"]],
    diagram: {
      labels: ["Search UI", "Request A", "Request B"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Abort the old fetch if the transport supports it. The sequence check also covers work that finished before cancellation.",
    },
  },
  {
    id: "frontend:next-rendering",
    title: "Next.js rendering and hydration",
    objective:
      "Distinguish request rendering, prerendering and interactive client boundaries",
    why: "App Router pages and layouts are Server Components by default. A Client Component can still produce initial HTML before hydration.",
    tradeoff:
      "Move interactive boundaries close to the controls that need them. Read request-only data on the server where appropriate.",
    mistake:
      "The use client directive does not make the initial page client-rendered only.",
    interview:
      "When is rendered HTML visible before an interactive control works?",
    prerequisites: ["frontend:state", "frontend:rendering"],
    sources: [
      [
        "Reference",
        "https://nextjs.org/docs/app/getting-started/server-and-client-components",
      ],
    ],
    diagram: {
      labels: ["Server", "HTML", "Client module"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "If a control needs browser-only state, use a deterministic first view and read the browser after hydration.",
    },
  },
  {
    id: "frontend:next-cache",
    title: "Next.js caching and revalidation",
    objective:
      "Separate server data, route output and client navigation caches",
    why: "In the Next.js 16 App Router previous caching model, explicit fetch cache options control server-side reuse. Route output and browser-held segments have separate lifetimes.",
    tradeoff:
      "Choose an explicit policy for shared catalog data and request-time data. Validate freshness through production requests.",
    mistake: "Rerendering a route does not guarantee an uncached origin fetch.",
    interview: "Why does a rerender still show the old catalog?",
    prerequisites: ["frontend:next-rendering", "frontend:http-cache"],
    sources: [
      [
        "Reference",
        "https://nextjs.org/docs/app/api-reference/functions/fetch",
      ],
    ],
    diagram: {
      labels: ["Origin", "Server data cache", "Rendered route"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "After a mutation, verify the appropriate server invalidation and what the client actually renders. Avoid sharing private account data.",
    },
  },
  {
    id: "frontend:next-routing",
    title: "Next.js routing and loading boundaries",
    objective: "Trace segment layouts, client transitions and route loading",
    why: "An App Router Link can navigate by changing the route segments below a shared layout. A full document reload creates a new tree.",
    tradeoff:
      "Put persistent controls in a shared layout. Use loading boundaries where slow segments deserve their own feedback.",
    mistake:
      "Prefetch can prepare route data without proving that the user visited or that a mutation should run.",
    interview: "Which parts of the app can survive a link transition?",
    prerequisites: ["frontend:next-rendering"],
    sources: [
      [
        "Reference",
        "https://nextjs.org/docs/app/getting-started/linking-and-navigating",
      ],
    ],
    diagram: {
      labels: ["Root layout", "Products segment", "Orders segment"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Reloading from scratch creates a new instance. State that must survive this case needs separate ownership.",
    },
  },
  {
    id: "frontend:performance",
    title: "Frontend performance and interaction latency",
    objective:
      "Measure queue delay, processing and presentation before optimizing",
    why: "A long task can delay input handling and the next paint even with no network wait.",
    tradeoff:
      "Measure representative interactions, break up main-thread work or move suitable CPU work to a worker.",
    mistake:
      "A single local timing does not establish field INP or a performance guarantee.",
    interview: "Why can a search feel frozen when its HTTP response is fast?",
    prerequisites: ["frontend:rendering"],
    sources: [["Reference", "https://web.dev/articles/inp"]],
    diagram: {
      labels: ["Task ms", "Frame budget ms", "Wait ms"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Use the same workload and input timing to compare. Check for slower completion or extra transfer costs too.",
    },
  },
  {
    id: "frontend:security",
    title: "Frontend security boundaries",
    objective:
      "Render untrusted strings as text and enforce authorization at the server",
    why: "Text rendering preserves a string as data. Inserting HTML hands content to the browser parser and requires a different trust contract.",
    tradeoff:
      "Keep user strings in safe text sinks. Enforce resource permission on the server and use reviewed safe components for rich content.",
    mistake: "Hiding a button does not protect the underlying operation.",
    interview: "How can a client display user text safely without trusting it?",
    prerequisites: ["frontend:narrowing", "spring:security-boundary"],
    sources: [
      [
        "Reference",
        "https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent",
      ],
    ],
    diagram: {
      labels: ["Response data", "UI sink", "Authorization"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Use a deterministic denial test and safe output. The client needs enough context to recover without exposing private data.",
    },
  },
  {
    id: "frontend:testing",
    title: "Testing frontend behavior",
    objective:
      "Choose unit, integration and browser checks for distinct evidence",
    why: "Each test boundary observes different effects. A good delayed API fixture separates optimistic presentation from confirmed persistence.",
    tradeoff:
      "Control latency and failure deterministically. Check accessible UI behavior and the actual request separately.",
    mistake:
      "Snapshot markup alone does not prove keyboard behavior or state recovery.",
    interview:
      "Which test would catch success shown before the server confirms a save?",
    prerequisites: ["frontend:forms", "frontend:focus", "frontend:races"],
    sources: [["Reference", "https://playwright.dev/docs/test-assertions"]],
    diagram: {
      labels: ["Layer", "Observation", "Remaining gap"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Release success on retry and compare operation ID and payload. Integration evidence includes the boundary, not just screen text.",
    },
  },
  {
    id: "frontend:api-recovery",
    title: "API integration and draft recovery",
    objective:
      "Handle HTTP failures, uncertain writes, conditional versions and exact retry",
    why: "A lost response leaves durability unknown. A stable operation ID, payload and expected revision support reconciliation.",
    tradeoff:
      "Keep confirmed records, local edits and the in-flight command distinct. Compare a conflicting server copy before retrying changed intent.",
    mistake:
      "A fresh operation ID on an uncertain retry can represent another mutation.",
    interview: "What should the retry preserve after an uncertain save?",
    prerequisites: [
      "frontend:races",
      "frontend:http-cache",
      "spring:idempotency",
    ],
    sources: [
      [
        "Reference",
        "https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/If-Match",
      ],
    ],
    diagram: {
      labels: ["Draft", "Operation", "Authority"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Confirmation advances the known base. Do not overwrite edits typed after submission with an earlier response.",
    },
  },
  {
    id: "frontend:debugging",
    title: "Frontend debugging and evidence",
    objective:
      "Correlate events, request IDs, state commits and server records",
    why: "A symptom can fit several histories. Compare request identities, completion order and durable state before naming the failing layer.",
    tradeoff:
      "Reproduce with fixed inputs and controlled delays. Measure state transitions and preserve sensitive data by using synthetic identifiers.",
    mistake:
      "The view showing an old value does not by itself establish an overwritten server record.",
    interview:
      "What observation distinguishes a stale reply from a lost update?",
    prerequisites: ["frontend:api-recovery", "frontend:performance"],
    sources: [
      [
        "Reference",
        "https://developer.chrome.com/docs/devtools/network/reference/",
      ],
    ],
    diagram: {
      labels: ["Browser view", "Network", "Service"],
      links: [
        [0, 1],
        [1, 2],
      ],
      result:
        "Verify the corrected client ignores an obsolete reply and still reports a real rejected save. Success must match the latest accepted command.",
    },
  },
] satisfies FrontendLesson[];
