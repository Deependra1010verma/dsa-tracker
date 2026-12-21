import { useState } from "react";
import type { Table, Outcome } from "../../api/postgres/contract";
function Grid({ table: t }: { table: Table }) {
  const [page, set] = useState(0);
  if (t.samples)
    return (
      <>
        {t.rows.map((r, index) => (
          <details key={r[0]} open>
            <summary>
              {r[0]} · {r[2]} rows
            </summary>
            <p>{r[3]}</p>
            {r[4] && <p>{r[4]}</p>}
            {r[5] && (
              <details>
                <summary>Indexes</summary>
                <pre>{r[5]}</pre>
              </details>
            )}
            <small>First five records</small>
            <Grid table={t.samples![index]} />
          </details>
        ))}
      </>
    );
  return (
    <>
      <p>
        {t.count} rows returned · {t.affected ?? 0} affected{" "}
        {t.count > 100 ? " · first 100 shown" : ""}
      </p>
      {t.columns.length > 0 && (
        <div className="pg-table" tabIndex={0} role="region" aria-label="Query results">
          <table>
            <thead>
              <tr>
                {t.columns.map((c, i) => (
                  <th key={i}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.rows.slice(page * 10, page * 10 + 10).map((r, i) => (
                <tr key={i}>
                  {r.map((v, j) => (
                    <td key={j}>
                      {v === null ? (
                        <em>NULL</em>
                      ) : v === "" || v === "NULL" ? (
                        JSON.stringify(v)
                      ) : (
                        v
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {t.rows.length > 10 && (
        <div className="code-actions">
          <button disabled={!page} onClick={() => set(page - 1)}>
            Previous rows
          </button>
          Page {page + 1}
          <button disabled={(page + 1) * 10 >= t.rows.length} onClick={() => set(page + 1)}>
            Next rows
          </button>
        </div>
      )}
    </>
  );
}
export default function Results({ out, previous }: { out: Outcome; previous?: string }) {
  const [n, show] = useState(1);
  return (
    <section className="pg-result">
      <strong role="status">
        {
          {
            passed: "Protected datasets passed",
            wrong: "Example mismatch",
            error: "Query error",
            sample: "Example passed",
            ran: "Executed",
            cancelled: "Cancelled",
            offline: "Database unavailable",
          }[out.status]
        }{" "}
        · {out.ms} ms
      </strong>
      {out.init !== undefined && (
        <small>
          {" "}
          · setup {out.init} ms · query {out.query} ms
        </small>
      )}
      {out.note && <p>{out.note}</p>}
      {out.table && <Grid table={out.table} />}
      {out.steps && (
        <>
          <p>
            Recorded now in two PostgreSQL sessions. Predict the next result before revealing it.
          </p>
          <pre>{out.steps.slice(Math.max(0, n - 7), n).join("\n")}</pre>
          <div className="code-actions">
            <button disabled={n === 1} onClick={() => show(n - 1)}>
              Back
            </button>
            <button disabled={n === out.steps.length} onClick={() => show(n + 1)}>
              Next event
            </button>
            {n} / {out.steps.length}
            <button onClick={() => show(out.steps!.length)}>Show outcome</button>
          </div>
          <details>
            <summary>Complete trace</summary>
            <pre>{out.steps.join("\n")}</pre>
          </details>
        </>
      )}
      {out.plan && (
        <>
          <p>
            Read from the deepest node up. Compare estimated rows with actual rows per loop. A
            sequential scan reads the table, an index targets keys and a bitmap groups heap visits.
            Check rows removed, sort method and join loops. Extra indexes increase write costs.
          </p>
          <p>
            Costs are estimates. ANALYZE executes the query. Plans and timings depend on the data
            and environment.
          </p>
          <div className={previous ? "code-compare" : ""}>
            {previous && (
              <pre>
                Previous{"\n"}
                {previous}
              </pre>
            )}
            <pre>{out.plan}</pre>
          </div>
        </>
      )}
    </section>
  );
}
