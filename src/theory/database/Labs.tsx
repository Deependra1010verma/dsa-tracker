import { useState, type ReactNode } from "react";
import { PredictionReveal } from "../../components/PredictionReveal";
import { StoryDiagram, type Diagram } from "../film/StoryDiagram";
import WatchFilm, { type Chapter } from "../film/WatchFilm";
import {
  joinQuery,
  joinRows,
  joinTypes,
  lifecycle,
  queryStrategies,
  staff,
  teams,
  type JoinType,
  type JoinRow,
} from "./models";

export type LabId = "joins" | "entity" | "queries";
const querySql = {
  lazy: "select l1_0.purchase_id,l1_0.id from purchase_lines l1_0 where l1_0.purchase_id=?",
  fetch:
    "select p1_0.id,l1_0.purchase_id,l1_0.id,p1_0.status,p1_0.version from purchases p1_0 left join purchase_lines l1_0 on p1_0.id=l1_0.purchase_id order by p1_0.id",
  projection:
    "select p1_0.id,count(l1_0.id) from purchases p1_0 left join purchase_lines l1_0 on p1_0.id=l1_0.purchase_id group by p1_0.id order by p1_0.id",
};
const chapter = (
  name: string,
  code: string,
  en: string,
  hinglish: string,
): Chapter => ({ name, title: name, code, en, hinglish, seconds: 10 });
const films = {
  joins: [
    chapter(
      "Pair matching rows",
      joinQuery("INNER"),
      "Ada and Bo both match Fulfillment. The inner join returns a separate pair for each person.",
      "Ada aur Bo dono Fulfillment se match karte hain. Inner join har matching pair ke liye ek row deta hai.",
    ),
    chapter(
      "Keep the left side",
      joinQuery("LEFT"),
      "A left join also keeps Cy. Cy has no team, so the columns from the team side show NULL.",
      "Left join Cy ko bhi rakhta hai. Cy ki team nahi hai, toh team side ke columns NULL hain.",
    ),
    chapter(
      "Keep both sides",
      joinQuery("FULL"),
      "A full join also keeps Finance, even though no staff member is assigned to it.",
      "Full join Finance ko bhi rakhta hai, bhale hi us team mein koi staff assign nahi hai.",
    ),
  ],
  entity: [
    chapter(
      "Create a Java object",
      lifecycle[0].code,
      "An order created with new has no row yet and is outside the persistence context.",
      "New se bana order abhi persistence context ke baahar hai. Database mein abhi row nahi hai.",
    ),
    chapter(
      "Attach the order",
      lifecycle[1].code,
      "Persist makes the new order managed. This fixture uses an assigned ID; insert timing can vary with mapping and generator.",
      "Persist se order managed ho jaata hai. Is fixture mein ID hum dete hain. Insert ka time mapping aur generator par depend kar sakta hai.",
    ),
    chapter(
      "Flush the change",
      lifecycle[2].code,
      "Hibernate writes managed changes to the transaction. The writer sees its work. Another connection cannot see it until commit.",
      "Hibernate managed changes transaction mein likhta hai. Writer ko change dikhta hai. Doosri connection ko commit tak change nahi dikhega.",
    ),
    chapter(
      "Detach the instance",
      lifecycle[3].code,
      "The original Java object remains usable, but further changes to it are no longer tracked. Earlier flushed work can still be committed or rolled back.",
      "Java object ab bhi usable hai, lekin us par aage ke changes track nahi honge. Pehle flushed work ko commit ya rollback kar sakte ho.",
    ),
    chapter(
      "Remove through the context",
      lifecycle[4].code,
      "Find a managed instance and remove it. Flush sends the deletion. Commit finishes the transaction; rollback can still undo an uncommitted deletion.",
      "Managed instance find karo aur remove karo. Flush delete bhejta hai. Commit transaction finish karta hai, rollback uncommitted delete undo kar sakta hai.",
    ),
  ],
  queries: [
    chapter(
      "Read one hundred orders",
      queryStrategies.lazy.query,
      "The first SELECT loads one hundred orders but leaves their collections uninitialized in this fixture.",
      "Pehla SELECT sau orders laata hai. Is fixture mein lines collections abhi initialize nahi hui.",
    ),
    chapter(
      "Touch each lazy collection",
      querySql.lazy,
      "The loop accesses each collection. With batching and caching disabled, one hundred more SELECTs run. The total is one hundred and one.",
      "Loop har collection ko access karta hai. Batching aur caching band hain, toh sau aur SELECT chalte hain. Total ek sau ek.",
    ),
    chapter(
      "Choose the data shape",
      queryStrategies.fetch.query,
      "A fetch join returns orders and their lines with one SELECT in this fixture. For counts alone, use a report projection and return summary rows.",
      "Is fixture mein fetch join ek SELECT se orders aur lines laata hai. Agar sirf counts chahiye toh report projection se summary rows lo.",
    ),
  ],
};
const headings = {
  joins: "Where Did That Row Come From?",
  entity: "The Journey of a Hibernate Entity",
  queries: "One Request, 101 Queries",
};

function SourceTables({ selected }: { selected?: JoinRow }) {
  return (
    <div className="db-source-tables">
      <table>
        <caption>Staff</caption>
        <thead>
          <tr>
            <th scope="col">Employee</th>
            <th scope="col">Team ID</th>
          </tr>
        </thead>
        <tbody>
          {staff.map((entry) => (
            <tr
              key={entry.id}
              data-highlight={selected?.[0] === entry.name ? "" : undefined}
            >
              <th scope="row">{entry.name}</th>
              <td>{entry.team ?? "NULL"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table>
        <caption>Teams</caption>
        <thead>
          <tr>
            <th scope="col">Team ID</th>
            <th scope="col">Team</th>
          </tr>
        </thead>
        <tbody>
          {teams.map((entry) => (
            <tr
              key={entry.id}
              data-highlight={selected?.[1] === entry.name ? "" : undefined}
            >
              <td>{entry.id}</td>
              <th scope="row">{entry.name}</th>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function JoinExperiment() {
  const [type, setType] = useState<JoinType>("INNER");
  const [selected, select] = useState<JoinRow>();
  const rows = joinRows(type);
  return (
    <>
      <h2>Match employee and team rows</h2>
      <label>
        Join type
        <select
          aria-label="Join type"
          value={type}
          onChange={(event) => {
            setType(event.target.value as JoinType);
            select(undefined);
          }}
        >
          {joinTypes.map((value) => (
            <option key={value} value={value}>
              {value} JOIN
            </option>
          ))}
        </select>
      </label>
      <SourceTables selected={selected} />
      <pre className="film-code">
        <code>{joinQuery(type)}</code>
      </pre>
      <PredictionReveal
        headingLevel={3}
        key={type}
        legend="How many rows does this join return?"
        choices={["3", "4", "5"]}
        answer={String(rows.length)}
        revealLabel="Reveal joined rows"
      >
        <table>
          <caption>Join result · select a row to trace its source</caption>
          <thead>
            <tr>
              <th scope="col">Employee and team</th>
              <th scope="col">Pair type</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.join("/")}>
                <td>
                  <button
                    className="secondary-btn"
                    onClick={() => select(row)}
                    aria-pressed={
                      selected === row ||
                      (!!selected &&
                        selected[0] === row[0] &&
                        selected[1] === row[1])
                    }
                  >
                    {row[0] ?? "NULL"} · {row[1] ?? "NULL"}
                  </button>
                </td>
                <td>
                  {row.includes(null) ? "Unmatched side" : "Matching IDs"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          {selected
            ? "Source trace: " +
              (selected[0] ?? "no employee") +
              " and " +
              (selected[1] ?? "no team") +
              "."
            : "Ada and Bo each produce their own Fulfillment row."}
        </p>
      </PredictionReveal>
    </>
  );
}

function EntityBoard({ step }: { step: number }) {
  return (
    <div className="db-entity-board">
      <div>
        <small>Java instance</small>
        <strong>{lifecycle[step].state}</strong>
      </div>
      <div>
        <small>Persistence context</small>
        <strong>
          {step === 1 || step === 2
            ? "Tracking order"
            : step === 4
              ? "Removal scheduled"
              : "Outside context"}
        </strong>
      </div>
      <div>
        <small>SQL and visibility</small>
        <strong>{lifecycle[step].effect}</strong>
        <span>{step === 4 ? "Other readers see the old row until commit" : "No committed new row yet"}</span>
      </div>
    </div>
  );
}

function EntityExperiment() {
  const [step, setStep] = useState(0);
  const [finish, setFinish] = useState("commit");
  return (
    <>
      <h2>Trace a purchase through its context</h2>
      <div className="db-actions" aria-label="Entity lifecycle steps">
        {lifecycle.map(({ state }, index) => (
          <button
            className="secondary-btn"
            key={state}
            aria-pressed={step === index}
            onClick={() => setStep(index)}
          >
            {state}
          </button>
        ))}
      </div>
      <EntityBoard step={step} />
      <pre className="film-code">
        <code>{lifecycle[step].code}</code>
      </pre>
      <p>{lifecycle[step].sql}</p>
      <label>
        End the flushed insert transaction
        <select
          aria-label="Transaction ending"
          value={finish}
          onChange={(event) => setFinish(event.target.value)}
        >
          <option value="commit">Commit</option>
          <option value="rollback">Rollback</option>
        </select>
      </label>
      <PredictionReveal
        headingLevel={3}
        key={finish}
        legend="What can a separate reader see after this outcome?"
        choices={["Packed row", "No row"]}
        answer={finish === "commit" ? "Packed row" : "No row"}
        revealLabel="Reveal visibility"
      >
        <p>
          {finish === "commit"
            ? "The reader's new statement sees the committed packed row."
            : "The flushed insert is rolled back. A separate reader sees no new row."}
        </p>
      </PredictionReveal>
    </>
  );
}

function QueryBars() {
  return (
    <div
      className="db-query-bars"
      aria-label="Verified SELECT counts for the three strategies"
    >
      {Object.values(queryStrategies).map(({ label, count }) => (
        <div key={label}>
          <span>{label}</span>
          <span className="db-bar">
            <i style={{ width: count / 1.01 + "%" }} />
          </span>
          <strong>{count}</strong>
        </div>
      ))}
    </div>
  );
}

function QueryExperiment() {
  const [strategy, setStrategy] =
    useState<keyof typeof queryStrategies>("lazy");
  const { detail, count, query } = queryStrategies[strategy];
  return (
    <>
      <h2>Choose a data access strategy</h2>
      <p>
        Hibernate ORM 6.6.15.Final · 100 purchases, one line each, fresh
        context, no shared cache or batch fetching.
      </p>
      <label>
        Fetch strategy
        <select
          aria-label="Fetch strategy"
          value={strategy}
          onChange={(event) =>
            setStrategy(event.target.value as keyof typeof queryStrategies)
          }
        >
          {Object.entries(queryStrategies).map(([key, value]) => (
            <option key={key} value={key}>
              {value.label}
            </option>
          ))}
        </select>
      </label>
      <pre className="film-code">
        <code>{query}</code>
      </pre>
      <PredictionReveal
        headingLevel={3}
        key={strategy}
        legend="How many SELECTs ran in the fixture?"
        choices={["1", "100", "101"]}
        answer={String(count)}
        revealLabel="Reveal verified count"
      >
        <p>{detail}</p>
        <QueryBars />
        <pre className="film-code">
          <code>{querySql[strategy]}</code>
        </pre>
        <p>
          Counts describe executed SELECT statements. Row volume and latency
          depend on the query and workload.
        </p>
      </PredictionReveal>
    </>
  );
}

const joinDiagrams: readonly Diagram[] = [
  {
    labels: ["Ada", "Bo", "Fulfillment · 10"],
    links: [
      [0, 2],
      [1, 2],
    ],
    result: "Two matching pairs for one team",
  },
  {
    labels: ["Cy · no team", "LEFT JOIN", "Cy + NULL"],
    links: [
      [0, 2],
      [1, 2],
    ],
    result: "Unmatched employees stay in the result",
  },
  {
    labels: [
      "Cy · no team",
      "Finance · no staff",
      "Cy + NULL",
      "NULL + Finance",
    ],
    links: [
      [0, 2],
      [1, 3],
    ],
    result: "FULL keeps both unmatched sides",
  },
];

export function DatabaseFilm({
  lab,
  onExplore,
}: {
  lab: LabId;
  onExplore: () => void;
}) {
  function visual(index: number, progress: number, still: boolean): ReactNode {
    if (lab === "joins")
      return (
        <StoryDiagram
          diagram={joinDiagrams[index]}
          progress={still ? 1 : progress}
        />
      );
    if (lab === "entity") return <EntityBoard step={index} />;
    return index === 2 ? (
      <QueryBars />
    ) : (
      <StoryDiagram
        diagram={{
          labels: [
            "Request",
            "100 purchases",
            "Parent SELECT",
            index === 0 ? "Collections pending" : "100 line SELECTs",
          ],
          links: [
            [0, 2],
            [2, 1],
            [1, 3],
          ],
          active: index === 0 ? 2 : 3,
          result:
            index === 0
              ? "The parent rows arrive first"
              : "Accessing each collection adds one SELECT",
        }}
        progress={still ? 1 : progress}
      />
    );
  }
  return (
    <WatchFilm
      title={headings[lab]}
      subject={lab === "joins" ? "SQL joins" : "Hibernate ORM 6.6"}
      hideHeading
      showCode
      chapters={films[lab]}
      visual={visual}
      ending={
        <button className="primary-btn" onClick={onExplore}>
          Try the experiment
        </button>
      }
    />
  );
}

export const labHeadings = headings;

export function DatabaseExperiment({ lab }: { lab: LabId }) {
  return (
    <section className="db-experiment">
      {lab === "joins" ? (
        <JoinExperiment />
      ) : lab === "entity" ? (
        <EntityExperiment />
      ) : (
        <QueryExperiment />
      )}
    </section>
  );
}
