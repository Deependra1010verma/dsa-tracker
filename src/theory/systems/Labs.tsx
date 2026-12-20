import { useId, useState } from "react";
import { PredictionReveal } from "../../components/PredictionReveal";
import { StoryDiagram, type Diagram } from "../film/StoryDiagram";
import WatchFilm, { type Chapter } from "../film/WatchFilm";
import {
  accesses,
  diagnosticEvidence,
  incidents,
  lockTrace,
  pageSize,
  policies,
  schedule,
  stages,
  translate,
  workloads,
  type Policy,
} from "./models";
import type { SystemsLab } from "./content";

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <label htmlFor={id}>
      {label}
      <select
        id={id}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map(([key, name]) => (
          <option value={key} key={key}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

const scheduleNotes =
  "One CPU, known positive CPU bursts, no I/O, zero switch cost. FCFS/SJF are non-preemptive. Arrival ties use job ID. SJF considers arrival then ID when bursts tie. Round Robin preempts at each quantum and admits boundary arrivals before requeuing an unfinished job.";
export function Gantt({
  run,
  progress,
  active,
}: {
  run: ReturnType<typeof schedule>;
  progress?: number;
  active?: number;
}) {
  const end = run.slots.at(-1)!.end;
  return (
    <figure className="cpu-gantt">
      <figcaption>CPU allocation · time units</figcaption>
      <div className="cpu-segments" aria-label="Execution timeline">
        {run.slots.map(({ id, start, end }, i) => (
          <div
            className="cpu-segment"
            data-task={id}
            data-selected={i === active || undefined}
            key={start}
            style={{ flexGrow: end - start }}
          >
            <b>{id}</b>
            <small>
              {start}–{end}
            </small>
          </div>
        ))}
      </div>
      {progress !== undefined && (
        <progress
          max={end}
          value={end * progress}
          aria-label="Timeline playback"
        />
      )}
    </figure>
  );
}

function SchedulingLab() {
  const [policy, setPolicy] = useState<Policy>("fcfs");
  const [workload, setWorkload] = useState<keyof typeof workloads>("staggered");
  const [quantum, setQuantum] = useState("2");
  const [selected, setSelected] = useState(0);
  const jobs = workloads[workload];
  const run = schedule(jobs, policy, Number(quantum));
  const slice = run.slots[selected];
  return (
    <>
      <h2>Compare scheduling policies</h2>
      <p>{scheduleNotes}</p>
      <div className="db-actions">
        <Choice
          label="Scheduling policy"
          value={policy}
          options={Object.entries(policies) as [Policy, string][]}
          onChange={(next) => {
            setPolicy(next);
            setSelected(0);
          }}
        />
        <Choice
          label="Workload"
          value={workload}
          options={[
            ["staggered", "Staggered arrivals"],
            ["gaps", "Idle gaps"],
            ["ties", "Arrival and burst ties"],
          ]}
          onChange={(next) => {
            setWorkload(next);
            setSelected(0);
          }}
        />
        {policy === "rr" && (
          <Choice
            label="Time quantum"
            value={quantum}
            options={[
              ["1", "1 unit"],
              ["2", "2 units"],
              ["3", "3 units"],
            ]}
            onChange={(next) => {
              setQuantum(next);
              setSelected(0);
            }}
          />
        )}
      </div>
      <Gantt run={run} active={selected} />
      <Choice
        label="Inspect CPU slice"
        value={String(selected)}
        options={run.slots.map(({ id, start, end }, i) => [
          String(i),
          id + " · " + start + "–" + end,
        ])}
        onChange={(next) => setSelected(Number(next))}
      />
      <p>
        <strong>Ready queue at dispatch, excluding the running job:</strong>{" "}
        {slice.waiting.join(" → ") || "Empty"}
      </p>
      <div className="systems-table">
        <table>
          <caption>Job timing</caption>
          <thead>
            <tr>
              {[
                "Job",
                "Arrival",
                "Burst",
                "Wait",
                "Turnaround",
                "Response",
              ].map((name) => (
                <th key={name} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {run.metrics.map((row, i) => (
              <tr key={row.id}>
                <th scope="row">{row.id}</th>
                <td>{jobs[i].arrival}</td>
                <td>{jobs[i].burst}</td>
                <td>{row.wait}</td>
                <td>{row.turnaround}</td>
                <td>{row.response}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details>
        <summary>How are the metrics calculated?</summary>
        <p>
          Turnaround is completion minus arrival. Response is first dispatch
          minus arrival. Waiting is turnaround minus burst in this CPU-only
          model.
        </p>
      </details>
    </>
  );
}

export function memoryDiagram(index: number, repaired = false): Diagram {
  const item = accesses[index];
  const result = translate(item, repaired);
  return {
    labels: [
      "Virtual " + item.address.toString(16).padStart(4, "0") + " hex",
      (result.tlb ? "TLB hit" : "TLB miss") + "\nPage " + result.page,
      result.frame === null ? result.result : "Frame " + result.frame,
      "Offset " + result.offset,
    ],
    links: [
      [0, 1],
      [1, 2],
      [0, 3],
    ],
    active: 2,
    result:
      result.physical === null
        ? "The CPU cannot complete this access yet"
        : "Physical byte address " + result.physical,
  };
}

function MemoryLab() {
  const [caseIndex, setCaseIndex] = useState(0);
  const [repaired, setRepaired] = useState(false);
  const item = accesses[caseIndex];
  const result = translate(item, repaired);
  return (
    <>
      <h2>Translate a virtual address</h2>
      <p>
        Conceptual model · {pageSize.toLocaleString("en-US")}-byte pages, one
        address space, simplified single-level page table, free frame 12 for the
        demand fault.
      </p>
      <Choice
        label="Memory access"
        value={String(caseIndex)}
        options={accesses.map(({ label }, i) => [String(i), label])}
        onChange={(value) => {
          setCaseIndex(Number(value));
          setRepaired(false);
        }}
      />
      <p>
        <code>0x{item.address.toString(16)}</code> splits into virtual page{" "}
        <strong>{result.page}</strong> and byte offset{" "}
        <strong>{result.offset}</strong>.
      </p>
      <PredictionReveal
        headingLevel={3}
        key={caseIndex}
        legend="What happens on the first lookup?"
        choices={["Physical address", "Page fault", "Invalid access"]}
        answer={translate(item).result}
        revealLabel="Reveal translation"
      >
        <StoryDiagram diagram={memoryDiagram(caseIndex, repaired)} />
        <div className="systems-table">
          <table>
            <caption>Page table for this address space</caption>
            <thead>
              <tr>
                <th scope="col">Page</th>
                <th scope="col">Mapping</th>
                <th scope="col">Frame</th>
              </tr>
            </thead>
            <tbody>
              {accesses.map((page, i) => {
                const entry = translate(page, repaired && i === caseIndex);
                return (
                  <tr key={page.key}>
                    <th scope="row">{entry.page}</th>
                    <td>
                      {entry.frame !== null
                        ? "Present"
                        : page.valid
                          ? "Valid, non-present"
                          : "Unmapped"}
                    </td>
                    <td>{entry.frame ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {result.physical !== null && (
          <p>
            <code>
              {result.frame} × {pageSize} + {result.offset} = {result.physical}
            </code>
          </p>
        )}
        {item.key === "demand" && !repaired && (
          <button
            type="button"
            className="secondary-btn"
            onClick={() => setRepaired(true)}
          >
            Map frame 12 and retry
          </button>
        )}
        {repaired && (
          <p role="status">
            The handler installed frame 12. The retried instruction uses the
            refilled translation.
          </p>
        )}
      </PredictionReveal>
    </>
  );
}

export function lockDiagram(frame: ReturnType<typeof lockTrace>[number]): Diagram {
  const links: (readonly [number, number])[] = [];
  const workerIndex = { A: 0, B: 1 };
  if (frame.owners.L1) links.push([2, workerIndex[frame.owners.L1]]);
  if (frame.owners.L2) links.push([3, workerIndex[frame.owners.L2]]);
  if (frame.waiting.A) links.push([0, frame.waiting.A === "L1" ? 2 : 3]);
  if (frame.waiting.B) links.push([1, frame.waiting.B === "L1" ? 2 : 3]);
  return {
    labels: [
      "Worker A" + (frame.waiting.A ? "\nWaiting for " + frame.waiting.A : ""),
      "Worker B" + (frame.waiting.B ? "\nWaiting for " + frame.waiting.B : ""),
      "Lock L1\n" + (frame.owners.L1 ? "Held by " + frame.owners.L1 : "Free"),
      "Lock L2\n" + (frame.owners.L2 ? "Held by " + frame.owners.L2 : "Free"),
    ],
    links,
    active: workerIndex[frame.worker],
    result: frame.cycle
      ? "Cycle: A waits for B; B waits for A"
      : "No circular wait at this step",
  };
}
function LockLab() {
  const [order, setOrder] = useState("mixed");
  const [step, setStep] = useState(0);
  const frames = lockTrace(order === "consistent");
  const current = frames[step];
  return (
    <>
      <h2>Follow lock ownership and waits</h2>
      <p>
        Worker A acquires L1 first. Change B's policy to see how a single
        acquisition order changes the outcome.
      </p>
      <Choice
        label="Lock order"
        value={order}
        options={[
          ["mixed", "A: L1 then L2 · B: L2 then L1"],
          ["consistent", "Both: L1 then L2"],
        ]}
        onChange={(value) => {
          setOrder(value);
          setStep(0);
        }}
      />
      <Choice
        label="Inspect action"
        value={String(step)}
        options={frames.map(({ worker, lock }, i) => [
          String(i),
          i +
            1 +
            ". " +
            worker +
            (lock === "release" ? " releases held locks" : " requests " + lock),
        ])}
        onChange={(next) => setStep(Number(next))}
      />
      <StoryDiagram diagram={lockDiagram(current)} />
      <p>
        <strong>Wait-for edges:</strong>{" "}
        {current.edges
          .map((target, i) => (target ? ["A", "B"][i] + " → " + target : null))
          .filter(Boolean)
          .join(" · ") || "None"}
        . Arrows from locks show ownership. Arrows from workers show requests
        still waiting.
      </p>
      <p>
        {current.cycle
          ? "Both workers hold a lock the other needs, and neither can release until it obtains the requested lock."
          : "A wait can exist without a cycle. Follow the owner to see whether it can still finish."}
      </p>
    </>
  );
}

function NetworkLab() {
  const [scenario, setScenario] = useState<keyof typeof incidents>("missing");
  const evidence = diagnosticEvidence(scenario);
  const incident = incidents[scenario];
  return (
    <>
      <h2>Find the earliest failing boundary</h2>
      <p>
        These are fixed observations replayed locally. Classify the boundary,
        then compare your explanation with the trace.
      </p>
      <Choice
        label="Incident"
        value={scenario}
        options={Object.entries(incidents).map(([key, value]) => [
          key as keyof typeof incidents,
          value.title,
        ])}
        onChange={setScenario}
      />
      <ol className="net-evidence" aria-label="Observed messages">
        {evidence.map(({ evidence }, i) => (
          <li key={i}>
            <code>{evidence}</code>
          </li>
        ))}
      </ol>
      <PredictionReveal
        headingLevel={3}
        key={scenario}
        legend="Which boundary first shows a failure?"
        choices={stages}
        answer={incident.stage}
        revealLabel="Reveal diagnosis"
      >
        <p>{incident.explanation}</p>
      </PredictionReveal>
    </>
  );
}

export function SystemsExperiment({ lab }: { lab: SystemsLab }) {
  switch (lab) {
    case "cpu":
      return <SchedulingLab />;
    case "memory":
      return <MemoryLab />;
    case "locks":
      return <LockLab />;
    case "network":
      return <NetworkLab />;
  }
}

const chapter = (
  name: string,
  code: string,
  en: string,
  hinglish: string,
): Chapter => ({ name, title: name, seconds: 10, en, hinglish, code });
const films = {
  cpu: [
    chapter(
      "Arrival order",
      "FCFS · run until completion",
      "Job A arrives first and holds the CPU for six units. Shorter jobs wait even when their work could finish quickly.",
      "Job A pehle aata hai aur chhe units CPU use karta hai. Chhote jobs wait karte hain.",
    ),
    chapter(
      "Shortest available job",
      "SJF · choose the shortest ready burst",
      "Shortest Job First can only choose a task that is ready. This run starts with A because neither short job has arrived.",
      "Shortest Job First sirf ready task choose kar sakta hai. Abhi A hi ready hai, toh A se shuru karo.",
    ),
    chapter(
      "Rotate at the quantum",
      "Round Robin · quantum 2 · boundary arrivals first",
      "After two units A goes to the back of the queue. B and C have arrived. Their first response is earlier under this schedule.",
      "Do units ke baad A queue ke end mein jaata hai. B aur C aa chuke hain. Is schedule mein unka first response jaldi aata hai.",
    ),
  ],
  memory: [
    chapter(
      "Cached translation",
      "0x102c → virtual page 1 · offset 44",
      "The translation cache holds page one's frame. Combine frame five with offset forty-four.",
      "Translation cache mein page one ka frame hai. Frame five ke saath offset forty-four jodo.",
    ),
    chapter(
      "Walk the page table",
      "0x2040 → virtual page 2 · offset 64",
      "A cache miss goes to the page table. The page is present, so translation succeeds without a demand fault.",
      "Cache miss par page table dekho. Page present hai, isliye demand fault ke bina translation hoti hai.",
    ),
    chapter(
      "Handle a non-present page",
      "0x307b → virtual page 3 · offset 123",
      "This mapping is valid but the page is not present. The handler supplies a frame and the instruction can retry.",
      "Mapping valid hai par page present nahi hai. Handler frame deta hai aur instruction retry hoti hai.",
    ),
  ],
  locks: [
    chapter(
      "Two separate owners",
      "A.lock(L1); B.lock(L2);",
      "Each worker holds one exclusive lock. If both need the other lock, the acquisition order matters.",
      "Dono workers ek exclusive lock hold karte hain. Doosra lock chahiye toh acquisition order matter karta hai.",
    ),
    chapter(
      "A circular wait",
      "A.wait(L2); B.wait(L1);",
      "A waits for B and B waits for A. Neither worker can reach the release in this schedule.",
      "A B ka wait karta hai aur B A ka. Is schedule mein koi bhi release tak nahi pahunchta.",
    ),
    chapter(
      "Apply one order",
      "lock(L1); lock(L2);",
      "Now both workers request L1 first. A may own both locks while B waits, but A can finish and release them.",
      "Ab dono L1 pehle request karte hain. B wait kar sakta hai, lekin A kaam karke locks release kar sakta hai.",
    ),
  ],
  network: [
    chapter(
      "Was an address returned?",
      "Simulated reply · authoritative NXDOMAIN",
      "A name error prevents this fresh navigation from reaching any server. Start with the resolver evidence.",
      "Name error ki wajah se yeh fresh navigation server tak nahi pahunchti. Pehle resolver evidence dekho.",
    ),
    chapter(
      "Did the service identify itself?",
      "TCP established · certificate name mismatch",
      "A working TCP connection only establishes transport. A certificate identity mismatch can stop the handshake before an HTTP request.",
      "TCP connection se transport ready hota hai. Certificate name mismatch HTTP request se pehle handshake rok sakta hai.",
    ),
    chapter(
      "Does a response tell the whole story?",
      "HTTP 200 · previous release ID",
      "The request succeeded at HTTP, but the release identifier is stale. Trace the cache, route and data source before deciding why.",
      "HTTP request successful hai, par release ID purani hai. Reason decide karne se pehle cache, route aur data source trace karo.",
    ),
  ],
};
export function SystemsFilm({
  lab,
  title,
  explore,
}: {
  lab: SystemsLab;
  title: string;
  explore: () => void;
}) {
  const visual = (index: number, progress: number, still: boolean) => {
    const fraction = still ? 1 : progress;
    if (lab === "cpu")
      return (
        <Gantt
          run={schedule(
            workloads.staggered,
            (["fcfs", "sjf", "rr"] as const)[index],
          )}
          progress={fraction}
        />
      );
    if (lab === "memory")
      return (
        <StoryDiagram diagram={memoryDiagram(index)} progress={fraction} />
      );
    if (lab === "locks")
      return (
        <StoryDiagram
          diagram={lockDiagram(
            index === 0
              ? lockTrace(false)[1]
              : index === 1
                ? lockTrace(false)[3]
                : lockTrace(true)[2],
          )}
          progress={fraction}
        />
      );
    const items = diagnosticEvidence(
      (["missing", "certificate", "stale"] as const)[index],
    );
    const latest = items.at(-1)!;
    return (
      <StoryDiagram
        diagram={{
          labels: [
            "Browser",
            index === 0
              ? "DNS resolver"
              : index === 1
                ? "TLS peer"
                : "Application",
            "Observation " + latest.stage,
          ],
          links: [
            [0, 1],
            [1, 2],
          ],
          active: 2,
          result:
            index === 0
              ? "Name does not exist"
              : index === 1
                ? "Requested name is not covered"
                : "HTTP succeeded, release is stale",
        }}
        progress={fraction}
      />
    );
  };
  return (
    <WatchFilm
      title={title}
      subject=""
      hideHeading
      showCode
      chapters={films[lab]}
      visual={visual}
      ending={
        <button className="primary-btn" onClick={explore}>
          Open the experiment
        </button>
      }
    />
  );
}
