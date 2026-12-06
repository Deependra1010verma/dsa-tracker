import { useEffect, useId, useRef, useState } from "react";
import {
  defaultOrderingRules, employeeComparator, employees, javaComparator, orderingFields,
  type OrderingField, type OrderingRules,
} from "../api/learning/javaOrdering";
import { SyntaxCodeBlock } from "./SyntaxCodeBlock";

const fields = Object.keys(orderingFields) as OrderingField[];
type Row = typeof employees[number];

function EmployeeTable({ rows, caption }: { rows: readonly Row[]; caption: string }) {
  return <table className="comparator-data">
    <caption>{caption}</caption>
    <thead><tr><th scope="col">ID</th><th scope="col">Name</th><th scope="col">Team</th><th scope="col">Score</th></tr></thead>
    <tbody>{rows.map((row) => <tr key={row.id}>
      <th scope="row">{row.id}</th><td>{row.name}</td><td>{row.team ?? "Missing"}</td><td>{row.score}</td>
    </tr>)}</tbody>
  </table>;
}

export function ComparatorPlayground() {
  const id = useId();
  const [rules, setRules] = useState(defaultOrderingRules);
  const [guess, setGuess] = useState("");
  const [result, setResult] = useState<readonly Row[]>();
  const resultTitle = useRef<HTMLHeadingElement>(null);
  const primary = useRef<HTMLSelectElement>(null);
  useEffect(() => { if (result) resultTitle.current?.focus(); }, [result]);

  function update(next: OrderingRules) {
    setRules(next);
    setGuess("");
    setResult(undefined);
  }

  return <section className="java-trace" aria-labelledby={id + "-title"}>
    <h3 id={id + "-title"}>Comparator playground</h3>
    <p>Choose how to order an employee report. Predict the first employee, then reveal the full order and compare it with the Java expression.</p>
    <div className="hash-experiment">
      <EmployeeTable rows={employees} caption="Employees in input order" />
      <div className="comparator-controls">
        <div><label htmlFor={id + "-field"}>Primary sort field</label>
          <select ref={primary} id={id + "-field"} value={rules.field} onChange={(event) => {
            const field = fields.find((entry) => entry === event.target.value);
            if (field) update({ ...rules, field, tie: field === rules.tie ? "input" : rules.tie });
          }}>{fields.map((field) => <option key={field} value={field}>{orderingFields[field]}</option>)}</select></div>
        <div><label htmlFor={id + "-direction"}>Primary direction</label>
          <select id={id + "-direction"} value={rules.direction} onChange={(event) => update({ ...rules, direction: event.target.value === "desc" ? "desc" : "asc" })}>
            <option value="asc">Ascending</option><option value="desc">Descending</option>
          </select></div>
        <div><label htmlFor={id + "-tie"}>Tie-breaking field</label>
          <select id={id + "-tie"} value={rules.tie} onChange={(event) => update({
            ...rules, tie: fields.find((entry) => entry === event.target.value) ?? "input",
          })}>
            <option value="input">Keep input order</option>
            {fields.filter((field) => field !== rules.field).map((field) => <option key={field} value={field}>{orderingFields[field]}</option>)}
          </select></div>
        <div><label htmlFor={id + "-tie-direction"}>Tie-breaking direction</label>
          <select id={id + "-tie-direction"} disabled={rules.tie === "input"} value={rules.tieDirection}
            onChange={(event) => update({ ...rules, tieDirection: event.target.value === "desc" ? "desc" : "asc" })}>
            <option value="asc">Ascending</option><option value="desc">Descending</option>
          </select></div>
        {(rules.field === "team" || rules.tie === "team") && <div><label htmlFor={id + "-nulls"}>Missing teams</label>
          <select id={id + "-nulls"} value={rules.nulls} onChange={(event) => update({ ...rules, nulls: event.target.value === "first" ? "first" : "last" })}>
            <option value="first">Nulls first</option><option value="last">Nulls last</option>
          </select></div>}
      </div>
      {!result && <form onSubmit={(event) => {
        event.preventDefault();
        if (guess) setResult([...employees].sort(employeeComparator(rules)));
      }}>
        <fieldset className="java-options"><legend>Who appears first?</legend>
          <div className="comparator-guesses">{employees.map((row) => <label key={row.id}>
            <input type="radio" name={id} value={row.id} checked={guess === row.id} onChange={() => setGuess(row.id)} />{row.name}
          </label>)}</div>
        </fieldset>
        <div className="java-actions"><button type="submit" className="primary-btn" disabled={!guess}>Reveal employee order</button></div>
      </form>}
      {result && <div className="java-evidence comparator-result">
        <h4 ref={resultTitle} tabIndex={-1}>
          {result[0].id === guess ? "Prediction matched" : "Prediction differed"} · {result[0].name} is first
        </h4>
        <p>{rules.tie === "input" ? "Matching primary values keep their input order."
          : `${orderingFields[rules.tie]} breaks primary ties. Rows that still tie keep their input order.`}</p>
        <EmployeeTable rows={result} caption="Sorted employee order" />
        <details className="java-details"><summary>Show the Java comparator</summary>
          <SyntaxCodeBlock language="java" code={javaComparator(rules)} />
        </details>
      </div>}
      <div className="java-actions"><button type="button" className="ghost-btn" onClick={() => { update(defaultOrderingRules); primary.current?.focus(); }}>Reset sorting rules</button></div>
    </div>
    <p className="java-model-note">This playground models List.sort with the displayed rows and Java String ordering for these names and teams. It keeps rows whose selected keys tie. Use a locale-aware comparator if a report requires language-specific ordering.</p>
  </section>;
}
