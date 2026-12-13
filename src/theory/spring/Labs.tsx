import { useState } from "react";
import { PredictionReveal } from "../../components/PredictionReveal";
import { StoryDiagram, type Diagram } from "../film/StoryDiagram";
import WatchFilm, { type Chapter } from "../film/WatchFilm";
import type { SpringLab } from "./content";
import cases from "./verifiedCases.json";

const nodes = [
  "Client",
  "Servlet container",
  "Security filters",
  "DispatcherServlet",
  "Controller",
  "Service",
  "Repository",
  "Database",
  "JSON response",
];
const snippets = {
  request:
    'POST /orders\nContent-Type: application/json\n\n{"sku":"PEN","quantity":2}',
  controller:
    "@PostMapping\nResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrder input, …)",
  service:
    "@Transactional\nOrderResponse place(String owner, CreateOrder request, String key)",
  stock:
    "UPDATE inventory SET available = available - ?\nWHERE sku = ? AND available >= ?",
  conflict: 'throw new Conflict("insufficient_stock");',
  checked:
    "@Transactional(rollbackFor = IOException.class)\nvoid checkedRollback() throws IOException",
  proxy:
    "orders.reserveThenFail();  // external call\nthis.reserveThenFail();    // self-invocation",
  required:
    "audit.required();     // joins existing transaction\naudit.requiresNew();  // calls a separate bean with REQUIRES_NEW",
  key: "POST /orders\nIdempotency-Key: order-82",
  claim:
    "INSERT INTO request_receipts (...) VALUES (...)\nON CONFLICT (owner, request_key) DO NOTHING",
  replay:
    "SELECT r.sku, r.quantity, o.id\nFROM request_receipts r JOIN orders o ON r.order_id = o.id\nWHERE r.owner = ? AND r.request_key = ?",
};

function RequestLane({ active }: { active: number }) {
  return (
    <ol className="spring-lane" aria-label="Request boundaries">
      {nodes.map((node, index) => (
        <li
          key={node}
          aria-current={index === active ? "step" : undefined}
          data-visited={index <= active || undefined}
        >
          {node}
        </li>
      ))}
    </ol>
  );
}

function Picker({
  label,
  rows,
  value,
  choose,
}: {
  label: string;
  rows: readonly { id: string; label: string }[];
  value: string;
  choose: (id: string) => void;
}) {
  return (
    <label className="spring-picker">
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(event) => choose(event.target.value)}
      >
        {rows.map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}

function CommitState({
  stock,
  orders,
  audit,
}: {
  stock: number;
  orders: number;
  audit?: number;
}) {
  return (
    <dl className="spring-state" aria-label="Committed database state">
      <div>
        <dt>Stock remaining</dt>
        <dd>{stock}</dd>
      </div>
      <div>
        <dt>Order rows</dt>
        <dd>{orders}</dd>
      </div>
      {audit !== undefined && (
        <div>
          <dt>Audit rows</dt>
          <dd>{audit}</dd>
        </div>
      )}
    </dl>
  );
}
const requestFlow: Record<
  string,
  { active: number; steps: readonly string[] }
> = {
  created: {
    active: 8,
    steps: [
      "Security allows the buyer",
      "DispatcherServlet selects the POST handler",
      "JSON becomes a DTO, then passes validation",
      "Service reserves inventory and Spring Data stores the order",
      "Transaction completes before the controller returns a 201 DTO",
    ],
  },
  malformed: {
    active: 3,
    steps: [
      "Security allows the buyer",
      "DispatcherServlet finds a matching handler",
      "Message conversion fails before the controller body executes",
    ],
  },
  invalid: {
    active: 3,
    steps: [
      "Security allows the buyer",
      "JSON conversion succeeds",
      "Validation rejects quantity zero before the controller body executes",
    ],
  },
  missing: {
    active: 6,
    steps: [
      "Security authenticates the buyer",
      "MVC binds the ID path variable",
      "Scoped lookup returns no row",
      "Controller advice maps the missing order to 404",
    ],
  },
  conflict: {
    active: 5,
    steps: [
      "Security and MVC validation pass",
      "The inventory UPDATE matches zero rows",
      "The service throws, rolls back and returns a 409 through advice",
    ],
  },
  unauthenticated: {
    active: 2,
    steps: [
      "Security cannot authenticate this request",
      "The authentication entry point returns 401 with a Basic challenge",
    ],
  },
  forbidden: {
    active: 2,
    steps: [
      "Security authenticates the viewer",
      "The viewer lacks the buyer role",
      "The security handler returns 403 before MVC",
    ],
  },
};

function RequestExperiment({ rejections }: { rejections: boolean }) {
  const [id, setId] = useState(rejections ? "malformed" : "created");
  const item = cases.requests.find((entry) => entry.id === id)!;
  const flow = requestFlow[id];
  const code =
    item.method +
    " " +
    item.target +
    (item.body ? "\nContent-Type: application/json\n\n" + item.body : "");
  return (
    <>
      <h2>
        {rejections
          ? "Identify the boundary that responds"
          : "Send a fixture request"}
      </h2>
      <Picker
        label="HTTP scenario"
        rows={cases.requests}
        value={id}
        choose={setId}
      />
      <pre className="film-code">
        <code>{code}</code>
      </pre>
      <PredictionReveal
        headingLevel={3}
        key={id}
        legend="Which status does the fixture return?"
        choices={["201", "400", "401", "403", "404", "409"]}
        answer={String(item.status)}
        revealLabel="Reveal verified response"
      >
        <RequestLane active={flow.active} />
        <ol className="spring-steps">
          {flow.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p>
          <strong>Boundary:</strong> {item.boundary}
        </p>
        <pre className="film-code">
          <code>
            {id === "created"
              ? 'HTTP 201\nLocation: /orders/1\n\n{"id":1,"sku":"PEN","quantity":2}'
              : "HTTP " +
                item.status +
                "\n\n" +
                JSON.stringify({ code: item.result })}
          </code>
        </pre>
        <CommitState stock={item.stock} orders={item.orders} />
      </PredictionReveal>
    </>
  );
}

const txCode: Record<string, string> = {
  success: "orders.succeed();  // reserve and save, then return",
  runtime:
    '@Transactional\nvoid unchecked() { reserveAndSave(); throw new IllegalStateException("fixture"); }',
  checked:
    '@Transactional\nvoid checked() throws IOException { reserveAndSave(); throw new IOException("fixture"); }',
  "checked-rollback": snippets.checked,
  required: snippets.required,
  "requires-new": snippets.required,
  proxy: snippets.proxy,
  self: snippets.proxy,
};
const txBecause: Record<string, string> = {
  success: "The outer service transaction commits both changes.",
  runtime:
    "The unchecked exception escapes the service proxy. The stock update and order insert roll back.",
  checked:
    "An IOException escapes. The default rollback rule commits both database changes, even though the caller receives an exception.",
  "checked-rollback":
    "The declared rollback rule includes IOException. Neither write commits.",
  required:
    "Audit joins the order transaction. Both scopes share the rollback.",
  "requires-new":
    "Audit commits independently before the outer failure. Order and stock changes roll back.",
  proxy:
    "An external call enters the transaction proxy. The exception rolls back the stock statement.",
  self: "The unannotated outer method calls the inner method directly. The inner annotation is bypassed, so the standalone JDBC statement commits before the exception.",
};
function TransactionExperiment() {
  const [id, setId] = useState("runtime");
  const item = cases.transactions.find((entry) => entry.id === id)!;
  const outcomes = [
    ...new Set(cases.transactions.map((entry) => entry.outcome)),
  ];
  return (
    <>
      <h2>Choose the transaction boundary</h2>
      <Picker
        label="Transaction scenario"
        rows={cases.transactions}
        value={id}
        choose={setId}
      />
      <pre className="film-code">
        <code>{txCode[id]}</code>
      </pre>
      <PredictionReveal
        headingLevel={3}
        key={id}
        legend="What commits after the call?"
        choices={outcomes}
        answer={item.outcome}
        revealLabel="Reveal database result"
      >
        <p>{txBecause[id]}</p>
        <CommitState
          stock={item.stock}
          orders={item.orders}
          audit={item.audit}
        />
        <p>
          Start state is 10 units, zero orders and zero audit rows. This
          compares Spring transaction boundaries on PostgreSQL, where isolation
          remains a separate choice.
        </p>
      </PredictionReveal>
    </>
  );
}
function RetryExperiment() {
  const [id, setId] = useState("match");
  const item = cases.retries.find((entry) => entry.id === id)!;
  const keyed = id !== "plain";
  const conflict = item.status === 409;
  return (
    <>
      <h2>Retry the order after a lost response</h2>
      <Picker
        label="Retry scenario"
        rows={cases.retries}
        value={id}
        choose={setId}
      />
      <pre className="film-code">
        <code>
          {keyed ? snippets.key : "POST /orders\n(no idempotency key)"}
          {"\n"}
          {conflict
            ? "Retry changes quantity from 2 to 3"
            : "Retry uses the same SKU and quantity"}
        </code>
      </pre>
      <PredictionReveal
        headingLevel={3}
        key={id}
        legend="How many orders are committed?"
        choices={["0", "1", "2"]}
        answer={String(item.orders)}
        revealLabel="Reveal retry outcome"
      >
        <ol className="spring-steps">
          <li>
            First request creates an order. The client has no usable response
            yet.
          </li>
          <li>
            {keyed
              ? "PostgreSQL enforces one receipt for the owner and key. A concurrent duplicate waits for the first transaction."
              : "The service treats the second POST as a fresh order."}
          </li>
          <li>
            {conflict
              ? "The stored payload differs. Return 409 idempotency_mismatch."
              : keyed
                ? "The payload matches. Replay the order ID, JSON and Location with 201."
                : "Return a new order ID and 201."}
          </li>
        </ol>
        <CommitState stock={item.stock} orders={item.orders} />
        <p>
          This guarantee covers the demonstrated transaction and key scope. Key
          retention and external side effects need separate design.
        </p>
      </PredictionReveal>
    </>
  );
}

export function SpringExperiment({ lab }: { lab: SpringLab }) {
  if (lab === "transaction") return <TransactionExperiment />;
  if (lab === "retry") return <RetryExperiment />;
  return <RequestExperiment rejections={lab === "rejection"} />;
}

const cue = (
  name: string,
  code: string,
  en: string,
  hinglish: string,
): Chapter => ({ name, title: name, seconds: 11, code, en, hinglish });
const films = {
  request: [
    cue(
      "Enter the servlet chain",
      snippets.request,
      "A buyer sends a JSON order. The servlet container invokes security filters first, which authenticate the buyer and check permission.",
      "Buyer JSON order bhejta hai. Servlet container pehle security filters chalata hai. Wahi identity aur permission check karte hain.",
    ),
    cue(
      "Make the controller argument",
      snippets.controller,
      "DispatcherServlet selects the handler. JSON conversion and validation finish before the controller method body runs.",
      "DispatcherServlet handler choose karta hai. Controller body chalne se pehle JSON conversion aur validation hoti hai.",
    ),
    cue(
      "Write and return",
      snippets.service,
      "The service reserves stock and the repository stores the order inside one transaction. After commit the controller returns a response DTO and its Location.",
      "Service stock reserve karti hai aur repository usi transaction mein order store karti hai. Commit ke baad controller DTO aur Location return karta hai.",
    ),
  ],
  rejection: [
    cue(
      "Check security before MVC",
      snippets.request,
      "No credentials gets a 401 challenge. A signed-in viewer lacks write access and gets 403. Neither reaches the controller.",
      "Credentials na ho toh 401 challenge milta hai. Viewer signed in ho kar bhi write nahi kar sakta, isliye 403. Dono controller tak nahi jaate.",
    ),
    cue(
      "Separate parsing from validation",
      snippets.controller,
      "Broken JSON fails conversion. A zero quantity parses but violates validation. Both return 400 with different codes.",
      "Broken JSON conversion mein fail hota hai. Zero quantity parse hoti hai par validation fail hoti hai. Dono 400 hain, codes alag hain.",
    ),
    cue(
      "Recognize a real business conflict",
      snippets.stock,
      "A well-formed order reaches the service. If the conditional update finds insufficient stock, the fixture returns 409 and keeps the database unchanged.",
      "Sahi request service tak pahunchti hai. Conditional update ko stock kam mile toh 409 aata hai aur database state wahi rehti hai.",
    ),
  ],
  transaction: [
    cue(
      "Catch the rollback rule",
      snippets.checked,
      "The checked exception alone does not roll back this default configuration. List it in rollbackFor to request rollback.",
      "Is default configuration mein checked exception akela rollback nahi karta. Rollback chahiye toh rollbackFor mein usse list karo.",
    ),
    cue(
      "Separate two transaction scopes",
      snippets.required,
      "Required joins the outer transaction. Requires New uses a separate transaction, so its audit can survive an outer rollback.",
      "Required outer transaction join karta hai. Requires New alag transaction use karta hai, toh audit outer rollback ke baad bhi bach sakta hai.",
    ),
    cue(
      "Trace the proxy boundary",
      snippets.proxy,
      "The external method call crosses the proxy. A this call does not. In the fixture's nontransactional caller, the JDBC write already committed when the error arrives.",
      "External call proxy se guzarti hai. This call nahi. Fixture ke nontransactional caller mein error se pehle JDBC write commit ho chuki hoti hai.",
    ),
  ],
  retry: [
    cue(
      "The response disappeared",
      snippets.key,
      "The order committed, but the client lost its response. Without a key, another POST can create another order.",
      "Order commit hua par response client ko nahi mila. Key ke bina doosra POST ek aur order bana sakta hai.",
    ),
    cue(
      "Claim the key atomically",
      snippets.claim,
      "Insert a receipt for this buyer and key inside the order transaction. An overlapping retry waits on PostgreSQL uniqueness.",
      "Buyer aur key ki receipt order transaction ke andar insert karo. Concurrent retry PostgreSQL uniqueness par wait karti hai.",
    ),
    cue(
      "Replay or reject",
      snippets.replay,
      "After commit, a matching retry gets the same order. A different SKU or quantity with the same key gets a conflict.",
      "Commit ke baad matching retry ko wahi order milta hai. Same key par alag SKU ya quantity ho toh conflict milta hai.",
    ),
  ],
};

const diagrams: Record<SpringLab, readonly Diagram[]> = {
  request: [
    {
      labels: ["Client", "Servlet", "Security filters"],
      links: [
        [0, 1],
        [1, 2],
      ],
      active: 2,
      result: "Authenticate and authorize",
    },
    {
      labels: [
        "DispatcherServlet",
        "Handler adapter",
        "DTO conversion",
        "Validation",
      ],
      links: [
        [0, 1],
        [1, 2],
        [2, 3],
      ],
      active: 3,
      result: "Build the handler arguments",
    },
    {
      labels: [
        "Controller",
        "Service transaction",
        "JPA repository",
        "PostgreSQL",
      ],
      links: [
        [0, 1],
        [1, 2],
        [2, 3],
      ],
      active: 1,
      result: "Commit then return JSON and Location",
    },
  ],
  rejection: [
    {
      labels: ["No identity", "Viewer role", "401 challenge", "403 denied"],
      links: [
        [0, 2],
        [1, 3],
      ],
      result: "Security handles these responses",
    },
    {
      labels: [
        "Broken JSON",
        "Quantity zero",
        "Conversion · 400",
        "Validation · 400",
      ],
      links: [
        [0, 2],
        [1, 3],
      ],
      result: "Neither runs the controller body",
    },
    {
      labels: ["Valid request", "Service rule", "No stock row", "409 Conflict"],
      links: [
        [0, 1],
        [1, 2],
        [2, 3],
      ],
      active: 3,
      result: "Well-formed can still be rejected",
    },
  ],
  transaction: [
    {
      labels: [
        "Checked exception",
        "Default rule",
        "Commit",
        "rollbackFor → rollback",
      ],
      links: [
        [0, 1],
        [1, 2],
        [0, 3],
      ],
      active: 3,
      result: "The rollback rule changes stored state",
    },
    {
      labels: [
        "Order scope",
        "Separate audit scope",
        "Order rollback",
        "Audit committed",
      ],
      links: [
        [0, 2],
        [1, 3],
      ],
      active: 3,
      result: "REQUIRES_NEW can preserve the audit",
    },
    {
      labels: [
        "External caller",
        "this invocation",
        "Proxy interceptor",
        "Direct method body",
      ],
      links: [
        [0, 2],
        [1, 3],
      ],
      result: "Only one path crosses the proxy",
    },
  ],
  retry: [
    {
      labels: ["POST", "Committed order", "Response lost", "Retry POST"],
      links: [
        [0, 1],
        [1, 2],
        [2, 3],
      ],
      active: 3,
      result: "The client cannot infer commit from a timeout",
    },
    {
      labels: [
        "Request A",
        "Request B",
        "Unique receipt",
        "One committed order",
      ],
      links: [
        [0, 2],
        [1, 2],
        [2, 3],
      ],
      active: 2,
      result: "PostgreSQL serializes competing claims",
    },
    {
      labels: ["Matching data", "Changed data", "Replay 201", "Reject 409"],
      links: [
        [0, 2],
        [1, 3],
      ],
      result: "Compare the command before replay",
    },
  ],
};

export function SpringFilm({
  lab,
  title,
  onExplore,
}: {
  lab: SpringLab;
  title: string;
  onExplore: () => void;
}) {
  return (
    <WatchFilm
      title={title}
      subject=""
      hideHeading
      showCode
      chapters={films[lab]}
      visual={(index, progress, still) => (
        <StoryDiagram
          diagram={diagrams[lab][index]}
          progress={still ? 1 : progress}
        />
      )}
      ending={
        <button className="primary-btn" onClick={onExplore}>
          Try the order fixture
        </button>
      }
    />
  );
}
