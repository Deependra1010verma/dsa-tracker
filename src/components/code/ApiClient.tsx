import { safeRequest, type RequestSpec } from "../../api/boot/catalog";
import type { View } from "../../api/execution/contract";

function parse(input: string): RequestSpec | undefined {
  try {
    const value = JSON.parse(input);
    if (safeRequest(value)) return value;
  } catch {
    /* recover from an imported draft */
  }
}
export function ApiClient({
  view,
  input,
  change,
}: {
  view: View;
  input: string;
  change: (s: string) => void;
}) {
  const examples = view.requests!;
  const recent = view.history
    .filter((a) => a.mode === "run")
    .map((a) => parse(a.source.input))
    .filter((r): r is RequestSpec => !!r);
  let value = examples[0];
  try {
    const raw = JSON.parse(input);
    if (raw && Object.keys(value).every((k) => typeof raw[k] === "string")) value = raw;
  } catch {
    /* default example */
  }
  const update = (part: Partial<RequestSpec>) => change(JSON.stringify({ ...value, ...part }));
  return (
    <details className="boot-client">
      <summary>
        API client · {value.method} {value.path}
      </summary>
      <small>
        Local service only. Each send resets data. Later examples replay earlier calls. Submit
        checks multi-request behavior.
      </small>
      <label>
        Load request
        <select value="" onChange={(e) => change(e.target.value)}>
          <option value="" disabled>
            Choose an example or recent request
          </option>
          {[examples, recent.slice(0, 8)].map((list, i) => (
            <optgroup key={i} label={i ? "Recent sends" : "Examples"}>
              {list.map((r, j) => (
                <option key={j} value={JSON.stringify(i ? r : { ...r, setup: j })}>
                  {j + 1} · {r.method} {r.path}
                  {!i && view.requestLabels?.[j] ? " · " + view.requestLabels[j] : ""}
                  {r.body ? " · " + r.body.slice(0, 45) : ""}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {!!value.setup && (
        <label>
          <input type="checkbox" checked onChange={() => update({ setup: 0 })} />
          Replay {value.setup} earlier example requests before sending
        </label>
      )}
      <div>
        <label>
          Method
          <select value={value.method} onChange={(e) => update({ method: e.target.value })}>
            {["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Path and query
          <input
            value={value.path}
            maxLength={160}
            onChange={(e) => update({ path: e.target.value })}
          />
        </label>
      </div>
      <div>
        <label>
          Test owner
          <select value={value.owner} onChange={(e) => update({ owner: e.target.value })}>
            <option>team-a</option>
            <option>team-b</option>
            <option value="">Anonymous</option>
          </select>
        </label>
        <label>
          If-Match
          <input
            inputMode="numeric"
            maxLength={7}
            placeholder="Version"
            value={value.match}
            onChange={(e) => update({ match: e.target.value })}
          />
        </label>
      </div>
      <label>
        JSON body
        <textarea
          rows={3}
          maxLength={1400}
          value={value.body}
          onChange={(e) => update({ body: e.target.value })}
        />
      </label>
      {!safeRequest(value) && (
        <p role="alert">Use a relative /api path, simple query values and a numeric version.</p>
      )}
    </details>
  );
}
