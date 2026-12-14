import { useState } from "react";
import type { PilotRef } from "../../../api/theory/javaPilot";
import {
  cart,
  initialCart,
  receipt,
  policies,
  guards,
  observation,
  schedule,
  operations,
} from "./model";

function Control({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: readonly string[];
  value: number;
  change: (i: number) => void;
}) {
  return (
    <label>
      {label}{" "}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(Number(e.target.value))}
      >
        {options.map((v, i) => (
          <option key={v} value={i}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
}
function CartLab() {
  const [state, set] = useState(initialCart);
  const actions = {
    call: "Call again",
    rebind: "Redirect p",
    replace: "Switch caller",
    copy: "Copy caller list into p",
    append: "Append via p",
  } as const;
  return (
    <>
      <h2>Which list gets the lime?</h2>
      <p>
        Start inside edit. Redirect the parameter first, append, then call
        again. Predict which path changes.
      </p>
      <output>
        {state.lists.map((list, i) => (
          <div key={i}>
            <b>
              {[
                state.caller === i ? "cart" : "",
                state.parameter === i ? "p" : "",
              ]
                .filter(Boolean)
                .join(" + ") || "spare"}
            </b>{" "}
            → {state.ids[i]} [ {list.join(", ")} ]
          </div>
        ))}
      </output>
      <div className="java-study-actions">
        {(Object.keys(actions) as (keyof typeof actions)[]).map((a) => (
          <button
            key={a}
            className="secondary-btn"
            onClick={() => set(cart(state, a))}
          >
            {actions[a]}
          </button>
        ))}
        <button onClick={() => set(initialCart)}>Reset</button>
      </div>
      <p>
        The simulator keeps two lists available. “Switch caller” changes cart
        while p keeps its binding. “Call again” starts a new call. Copying
        creates a fresh list with the same String elements, replacing the list
        outside cart.
      </p>
    </>
  );
}
function ReceiptLab() {
  const [mode, set] = useState(0);
  const [remove, clear] = useState(false),
    [edit, change] = useState(false),
    [access, expose] = useState(false);
  const result = receipt(mode, remove, edit, access);
  return (
    <>
      <h2>Keep yesterday’s quantity intact</h2>
      <p>
        Run the same edits against each design. The supplier retains the
        original Item even after clearing its basket.
      </p>
      <Control
        label="Storage policy"
        options={policies}
        value={mode}
        change={set}
      />
      <pre>
        {mode > 0 && <del>items = source;{"\n"}</del>}
        {
          [
            "items = source;",
            "items = Collections.unmodifiableList(source);",
            "items = List.copyOf(source);",
            "lines = source.stream()\n  .map(i -> new Line(i.qty)).toList();",
          ][mode]
        }
      </pre>
      {(
        [
          [edit, change, "Supplier changes Item quantity"],
          [remove, clear, "Supplier clears basket"],
          [access, expose, "Client tries clear through accessor"],
        ] as const
      ).map(([v, f, title]) => (
        <label key={title}>
          <input type="checkbox" checked={v} onChange={() => f(!v)} />
          {title}
        </label>
      ))}
      <output>
        Basket · {result.basket} → Receipt · {result.bill}
        {result.blocked ? " · accessor clear blocked" : ""}
      </output>
      <p>
        {
          [
            "Both clients can edit the same list.",
            "A view rejects clear but tracks its backing list.",
            "The list structure survives. Its mutable Item is still exposed.",
            "A record Line(int qty) captures the number. No mutable Item escapes.",
          ][mode]
        }
      </p>
    </>
  );
}
function VisibilityLab() {
  const [mode, set] = useState(0);
  const [read, choose] = useState(0);
  const possible = observation(mode);
  return (
    <>
      <h2>Can this observation be justified?</h2>
      <p>
        One writer sets data to 42 then ready to true. The reader sees true.
        Both fields start at their defaults. Assume no other writes.
      </p>
      <Control label="Publication" options={guards} value={mode} change={set} />
      <Control
        label="Proposed data read"
        options={["0", "42"]}
        value={read}
        change={choose}
      />
      <output>
        Writer →{" "}
        {
          [
            "no edge",
            "release X ⇥ acquire Y",
            "release X → acquire X",
            "volatile write → volatile read",
          ][mode]
        }{" "}
        → Reader
        <div>
          {possible.includes(read ? 42 : 0)
            ? possible.length === 1
              ? "Guaranteed"
              : "Permitted, not guaranteed"
            : "Excluded"}{" "}
          · data = {read ? 42 : 0}
        </div>
      </output>
      <p>
        {
          [
            "Seeing a plain flag does not order the data accesses. A stale read is possible.",
            "Synchronizing on unrelated objects leaves a data race.",
            "The critical sections use the same object. Seeing true here places the read after release.",
            "Reading that volatile write orders the earlier payload write before the later data read.",
          ][mode]
        }
      </p>
      <p>
        For either monitor option, the writer holds its lock for both writes and
        the reader holds its lock for both reads.
      </p>
      <p>
        Teaching abstraction of happens-before. No cache layout, waiting time or
        successful polling is implied.
      </p>
    </>
  );
}
function CounterLab() {
  const [mode, set] = useState(0);
  const [steps, run] = useState<number[]>([]);
  const state = schedule(mode, steps);
  const pair = mode >= 3;
  return (
    <>
      <h2>
        {pair
          ? "When can an auditor see a broken total?"
          : "Can two increments leave one?"}
      </h2>
      <Control
        label="Critical section"
        options={operations}
        value={mode}
        change={(m) => {
          set(m);
          run([]);
        }}
      />
      <p>
        {pair
          ? "Audit between steps. Move both tickets. Which critical section would you choose? Defend your choice by naming when a reader can enter."
          : "Choose the next worker. Compare A B A B with A A B B, then change the boundary."}
      </p>
      <output>
        {pair
          ? "Stock " +
            state.stock +
            " + reserved " +
            state.reserved +
            " = " +
            (state.stock + state.reserved) +
            " / 2"
          : "Shared count · " + state.value}
        <div>{state.log.join(" → ") || "No steps yet"}</div>
      </output>
      <div className="java-study-actions">
        {["A", "B"].map((name, i) => (
          <button
            key={name}
            className="primary-btn"
            disabled={state.done[i]}
            onClick={() => run([...steps, i])}
          >
            {name} ·{" "}
            {state.done[i]
              ? "done"
              : mode === 0
                ? state.reads[i] === null
                  ? "read"
                  : "write " + (state.reads[i]! + 1)
                : mode === 3
                  ? state.reads[i] === null
                    ? "stock − 1"
                    : "reserve + 1"
                  : pair
                    ? "move one"
                    : "increment"}
          </button>
        ))}
        <button className="secondary-btn" onClick={() => run([])}>
          Reset
        </button>
      </div>
      <p>
        {
          [
            "Each write uses that worker’s earlier read, even if the counter has since changed.",
            "incrementAndGet commits a complete update.",
            "One monitor covers the read, addition and write.",
            "Each call is atomic. An audit in the gap can report fewer than two tickets.",
            "The move and the audit use the same lock. Only states between critical sections are observable here.",
          ][mode]
        }
      </p>
    </>
  );
}
export function Lab({ edition }: { edition: PilotRef }) {
  const Experiment = {
    "java.alias@1": CartLab,
    "java.snapshot@1": ReceiptLab,
    "java.publish@1": VisibilityLab,
    "java.reserve@1": CounterLab,
  }[edition];
  return (
    <section className="pilot-lab" aria-label="Controlled experiment">
      <Experiment />
    </section>
  );
}
