import type { Settings } from "../../api/learning/board";
import { useState } from "react";
import { capacity, fields, limits, failures } from "./model";
import type { Architecture } from "../../api/learning/architecture";

type Props = { task: Architecture; settings?: Settings; persist?: (p: Settings) => void };
export function Estimate({ task, settings, persist }: Props) {
  const [daily, requests, peak, reads, kb] = task.n;
  const initial = [daily * 4, daily, requests, peak, reads, kb, 30, 3, 10000, 500, 25].map(String);
  const [scratch, local] = useState(initial),
    [answers, answer] = useState<string[]>([]),
    [show, reveal] = useState(false);
  const values = persist ? (settings?.values ?? initial) : scratch;
  const set = (v: string[]) => (persist ? persist({ values: v }) : local(v));
  const rows = capacity(values.map((x) => (x === "" ? NaN : Number(x))));
  return (
    <details>
      <summary>Estimate capacity · synthetic workload</summary>
      <p>
        Use decimal units. One equal payload per operation, one new record per write and one copy per
        cached object. Ignore overhead, compression and retries. Monthly users bound daily users. Even
        load per server at peak.
      </p>
      <div className="arch-grid">
        {fields.map((f, i) => (
          <label key={f}>
            {f}
            <input
              type="number"
              min={[4, 8, 10].includes(i) ? 0 : 1}
              max={limits[i]}
              value={values[i]}
              onChange={(e) => {
                set(values.map((x, j) => (i === j ? e.target.value : x)));
                answer([]);
                reveal(false);
              }}
            />
          </label>
        ))}
      </div>
      {!rows ? (
        <p role="alert">
          Enter whole amounts within the field limits. Daily users cannot exceed monthly users. Keep at
          least 1% usable capacity.
        </p>
      ) : (
        <>
          <p>
            Estimate one or more results. Allow 1% rounding except for whole servers. A blank stays
            unanswered. Compare the worked values after checking.
          </p>
          <div className="arch-grid">
            {rows.map(([name, value, formula], i) => {
              const guess = answers[i] ?? "";
              return (
                <label key={name}>
                  {name}
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={guess}
                    onChange={(e) => {
                      const copy = answers.slice();
                      copy[i] = e.target.value;
                      answer(copy);
                      reveal(false);
                    }}
                  />
                  {show && (
                    <small>
                      {!guess
                        ? "Skipped"
                        : Math.abs(+guess - value) <= (i === 8 ? 0 : Math.abs(value) * 0.01)
                          ? "Matches"
                          : "Review"}{" "}
                      · {i === 8 ? value : Number(value.toPrecision(6))} · {formula}
                    </small>
                  )}
                </label>
              );
            })}
          </div>
          <button
            disabled={
              !answers.some(Boolean) || answers.some((x) => x && (!Number.isFinite(+x) || +x < 0))
            }
            onClick={() => reveal(true)}
          >
            Check estimates
          </button>
        </>
      )}
      <button
        onClick={() => {
          set(initial);
          answer([]);
          reveal(false);
        }}
      >
        Reset estimates
      </button>
      <p>
        {persist
          ? "Save a design version to sync workload inputs and failure settings. Guesses stay local."
          : "Scratch calculations stay here."}
      </p>
    </details>
  );
}
type Failure = keyof typeof failures;
export function Experiment({ task, settings, persist }: Props) {
  const [kind, a, b] = settings?.scenario ?? [
    task.fault,
    String(failures[task.fault][3]),
    String(failures[task.fault][4]),
  ];
  const change = (scenario: [string, string, string]) => persist?.({ scenario });
  const [, left, right, x, y, unit, why, run] = failures[kind as Failure];

  const max =
    ({ node: 5, hot: 100, partition: +a, timeout: 10 } as Partial<Record<string, number>>)[kind] ??
    100000;
  const valid =
    (kind !== "stampede" || (+b > 0 && +b <= +a)) &&
    a !== "" &&
    b !== "" &&
    Number.isInteger(+a) &&
    Number.isInteger(+b) &&
    +a > 0 &&
    +a <= 1000000 &&
    +b >= 0 &&
    +b <= max;
  function reset(k: Failure) {
    change([k, String(failures[k][3]), String(failures[k][4])]);
  }
  return (
    <details>
      <summary>Failure simulator · {failures[kind as Failure][0]}</summary>
      <label>
        Scenario
        <select value={kind} onChange={(e) => reset(e.target.value as Failure)}>
          {Object.entries(failures).map(([id, v]) => (
            <option key={id} value={id}>
              {v[0]}
            </option>
          ))}
        </select>
      </label>
      <div className="arch-grid">
        <label>
          {left}
          <input
            type="number"
            min={1}
            max={1000000}
            value={a}
            onChange={(e) => change([kind, e.target.value, b])}
          />
        </label>
        <label>
          {right}
          <input
            type="number"
            min={0}
            max={max}
            value={b}
            onChange={(e) => change([kind, a, e.target.value])}
          />
        </label>
      </div>
      <p aria-live="polite">
        {valid ? (
          <>
            <strong>
              {+run(+a, +b).toFixed(3)} {unit}
            </strong>{" "}
            · starting value {run(x, y)} ({x}, {y})
          </>
        ) : kind === "stampede" ? (
          "Use at least one key, at most one per miss."
        ) : (
          "Use whole values from 1 to 1,000,000 and 0 to " + max + " respectively."
        )}
      </p>
      <p>{why}</p>
      <small>
        Synthetic arithmetic model. Excludes jitter, recovery delays and secondary bottlenecks.
      </small>
      <p>
        <button onClick={() => reset(kind as Failure)}>Reset scenario</button>
      </p>
    </details>
  );
}
