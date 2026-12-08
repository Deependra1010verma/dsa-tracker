import { bookingTrace, claim, readSeat, type Mode } from "../episode";

function TraceTable({ mode }: { mode: Mode }) {
  return (
    <table className="eval-trace">
      <caption>
        {mode === "race" ? "Two confirmations" : "One confirmation"}
      </caption>
      <thead>
        <tr>
          <th scope="col">Operation</th>
          <th scope="col">Mira</th>
          <th scope="col">Dev</th>
          <th scope="col">Owner</th>
        </tr>
      </thead>
      <tbody>
        {bookingTrace(mode, "A")
          .slice(1)
          .map((frame) => (
            <tr key={frame.title}>
              <th scope="row">{frame.title}</th>
              <td>{frame.receipts.A}</td>
              <td>{frame.receipts.B}</td>
              <td>{frame.owner ?? "NULL"}</td>
            </tr>
          ))}
      </tbody>
    </table>
  );
}

export function Written({
  ready,
  onReady,
  onFinish,
}: {
  ready: boolean;
  onReady: () => void;
  onFinish: () => void;
}) {
  return (
    <main className="evaluation written">
      <article className="sheet">
        <p className="eyebrow">Written walkthrough · DBMS</p>
        <h1>The Last Ticket</h1>
        <p>
          It’s 23:58. Mira and Dev tap Book at different platforms. Both screens
          say the night train has one window seat left, 14A. You’re on call for
          the booking service. What will the two callers see?
        </p>
        <h2>Both requests read the same state</h2>
        <p>
          Request A belongs to Mira and request B to Dev. Their reads both
          finish while the owner is NULL. Reading the row gives each caller an
          observation. The seat remains open until a write commits.
        </p>
        <pre>{readSeat}</pre>
        <h2>What do the writes check?</h2>
        <p>
          Predict how many callers can get a confirmation if the write below
          checks only the seat ID. Then compare your prediction with the trace.
        </p>
        <pre>{claim("race")}</pre>
        <details>
          <summary>Inspect the two receipts</summary>
          <TraceTable mode="race" />
          <p>
            A’s write assigns A as owner and returns the seat ID. B still acts
            on its earlier read. Its write also matches the row, returns the
            seat ID and replaces A with B. Each caller receives confirmation
            after its own commit. If B writes first, A becomes the final owner
            and both callers still receive confirmation.
          </p>
        </details>
        <h2>Let the write check availability</h2>
        <p>
          Add the ownership condition to the update. Each committed write
          evaluates it against the seat row. A gets one returned row and can
          confirm after commit. B gets zero rows because A already owns 14A, so
          the service sends a sold-out response. If B writes first, B gets the
          confirmation and A gets sold out.
        </p>
        <pre>{claim("repair")}</pre>
        <TraceTable mode="repair" />
        <h2>Keep the invariant visible</h2>
        <ul>
          <li>
            Availability observed by a read can go stale before the write.
          </li>
          <li>
            Check and claim in the same update against the unique resource row.
          </li>
          <li>
            Confirm after a successful commit. In this model, zero rows means
            unavailable.
          </li>
        </ul>
        <details>
          <summary>Model assumptions and limits</summary>
          <p>
            SQLite uses one primary-key row, nullable owner, separate autocommit
            statements on two connections and both reads finishing first. The
            clients share a database. A busy error or rollback requires explicit
            handling. Payments, duplicate request delivery and multi-seat
            bookings need additional rules. Disabling a button affects only one
            client.
          </p>
        </details>
        <div className="transport">
          <button disabled={ready} onClick={onReady}>
            {ready ? "Readiness marked" : "I could explain it now"}
          </button>
          <button className="primary" onClick={onFinish}>
            Continue to assessment →
          </button>
        </div>
      </article>
    </main>
  );
}
