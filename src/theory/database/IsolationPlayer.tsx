import snapshotFilm from "./media/snapshot-replay.mp4?url&no-inline";
import snapshotCaptions from "./media/snapshot-replay.vtt?url&no-inline";
import mediaLicense from "./media/LICENSE.txt?url&no-inline";
import { useLayoutEffect, useState, type CSSProperties } from "react";
import type { Position } from "../../api/theory/contract";
import { PredictionReveal } from "../../components/PredictionReveal";
import type { PlayerPractice } from "../PlayerPractice";
import { QuickSheet } from "../film/QuickSheet";
import WatchFilm from "../film/WatchFilm";
import {
  isolationFrames,
  isolationLevels,
  isolationNames,
  isolationReadings,
  writerActions,
  type IsolationLevel,
  type WriterAction,
} from "./models";
import "./database.css";

const title = "Same Query, Different Answer";
const query = "SELECT quantity FROM inventory WHERE id = 1;";
type Scene = { level: IsolationLevel; action: WriterAction; step: number };
const initialScene: Scene = {
  level: "read-committed",
  action: "commit",
  step: 0,
};

function restore(position: Position | null | undefined): Scene {
  if (!position) return initialScene;
  const [level, action] = position.scenario.split(":");
  const step = isolationFrames.findIndex((frame) => frame === position.frame);
  if (
    !isolationLevels.includes(level as IsolationLevel) ||
    !writerActions.includes(action as WriterAction) ||
    step < 0
  )
    return initialScene;
  return {
    level: level as IsolationLevel,
    action: action as WriterAction,
    step,
  };
}

function position({ level, action, step }: Scene): Position {
  return {
    scene: "trace",
    scenario: level + ":" + action,
    frame: isolationFrames[step],
  };
}

const steps = [
  "Begin reader transaction",
  "Read the original row",
  "Writer updates without commit",
  "Resolve the writer transaction",
  "Read again in the same transaction",
  "Read in a fresh transaction",
];

function timeline(scene: Scene) {
  const { level, action, step } = scene;
  const observed = isolationReadings(level, action);
  const values = [
    null,
    observed.first,
    observed.pending,
    null,
    observed.second,
    observed.fresh,
  ];
  return {
    reader:
      step === 0
        ? "BEGIN"
        : step === 3
          ? "Waiting for next SELECT"
          : "Ordinary SELECT",
    writer:
      step < 2
        ? "No change yet"
        : step === 2
          ? "UPDATE → 7 · pending"
          : action === "commit"
            ? "COMMIT acknowledged"
            : "ROLLBACK acknowledged",
    observed: values[step],
    lastCommitted: step >= 3 && action === "commit" ? 7 : 12,
  };
}

function VisibilityBoard({
  scene,
  progress = 1,
}: {
  scene: Scene;
  progress?: number;
}) {
  const trace = timeline(scene);
  return (
    <div
      className="db-visibility"
      style={{ "--db-progress": 100 * progress + "%" } as CSSProperties}
    >
      <div className="db-flowline" />
      <div className="db-session">
        <strong>Reader · {isolationNames[scene.level]}</strong>
        <code>{trace.reader}</code>
        <span>
          {trace.observed === null
            ? "No new result"
            : "Quantity " + trace.observed}
        </span>
      </div>
      <div className="db-session">
        <strong>Writer · separate connection</strong>
        <code>{trace.writer}</code>
        <span>Committed quantity {trace.lastCommitted}</span>
      </div>
    </div>
  );
}

export function IsolationExplore({
  practice,
}: {
  practice?: PlayerPractice;
  onRecall?: () => void;
}) {
  const [scene, setScene] = useState(() => restore(practice?.initial));
  const bookmark = position(scene);
  const predicted = practice?.predictions[bookmark.scenario]?.choice;
  const trace = timeline(scene);
  const update = (change: Partial<Scene>) => {
    setScene({ ...scene, ...change });
  };
  useLayoutEffect(() => {
    practice?.onPosition(position(scene));
  }, [practice?.onPosition, scene]);
  return (
    <section className="isolation-explore" aria-label="Two PostgreSQL sessions">
      <h2>{title}</h2>
      <p>
        PostgreSQL 17 · One inventory row · Statement order fixed by the
        fixture.
      </p>
      <div className="db-actions">
        <label>
          Reader isolation
          <select
            aria-label="Reader isolation"
            value={scene.level}
            onChange={(event) =>
              update({ level: event.target.value as IsolationLevel, step: 0 })
            }
          >
            {isolationLevels.map((level) => (
              <option key={level} value={level}>
                {isolationNames[level]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Writer outcome
          <select
            aria-label="Writer outcome"
            value={scene.action}
            onChange={(event) =>
              update({ action: event.target.value as WriterAction, step: 0 })
            }
          >
            <option value="commit">Commit</option>
            <option value="rollback">Rollback</option>
          </select>
        </label>
      </div>
      <h3>{steps[scene.step]}</h3>
      <VisibilityBoard scene={scene} />
      <pre className="film-code">
        <code>
          {trace.reader === "Ordinary SELECT"
            ? query
            : scene.step === 0
              ? "BEGIN ISOLATION LEVEL " +
                isolationNames[scene.level].toUpperCase() +
                ";"
              : scene.action.toUpperCase() + ";"}
        </code>
      </pre>
      {scene.step === 3 && (
        <PredictionReveal
          key={bookmark.scenario}
          legend="Predict the second quantity"
          choices={["12", "7"]}
          answer={String(isolationReadings(scene.level, scene.action).second)}
          savedChoice={predicted}
          onCheck={
            practice
              ? (choice) => practice.onPredict(bookmark.scenario, choice)
              : undefined
          }
          revealLabel="Check isolation prediction"
        >
          <p>Use the reader's snapshot boundary and the writer's outcome.</p>
        </PredictionReveal>
      )}
      <div className="db-actions">
        <button
          className="secondary-btn"
          disabled={scene.step === 0}
          onClick={() => update({ step: scene.step - 1 })}
        >
          Previous statement
        </button>
        {scene.step < 5 && (
          <button
            className="primary-btn"
            disabled={scene.step === 3 && predicted === undefined}
            onClick={() => update({ step: scene.step + 1 })}
          >
            Next statement
          </button>
        )}
      </div>
    </section>
  );
}

const film = [
  {
    name: "First read",
    title: "One row, two transactions",
    seconds: 9,
    en: "A stock report reads twelve units. The reader now has a result, and a separate connection is about to reserve five units.",
    hinglish:
      "Stock report mein baarah units hain. Reader ko result mila. Doosri connection ab paanch units reserve karegi.",
    code: query,
  },
  {
    name: "Pending write",
    title: "The writer has only a pending version",
    seconds: 10,
    en: "An update produces quantity seven for the writer. Before commit, another connection's ordinary SELECT still sees twelve.",
    hinglish:
      "Update ke baad writer ko saat dikhta hai. Commit se pehle doosri connection ka normal SELECT ab bhi baarah dekhta hai.",
    code: "UPDATE inventory SET quantity = 7 WHERE id = 1;",
  },
  {
    name: "Read Committed",
    title: "The next statement sees the commit",
    seconds: 10,
    en: "The writer commits. At Read Committed, the reader's second SELECT takes a new snapshot and sees seven.",
    hinglish:
      "Writer commit karta hai. Read Committed mein doosra SELECT naya snapshot leta hai aur saat dekhta hai.",
    code: query,
  },
  {
    name: "Repeatable Read",
    title: "The earlier snapshot still sees twelve",
    seconds: 11,
    en: "Replay with Repeatable Read. The first query precedes the writer's commit, so the second ordinary SELECT still sees twelve. A fresh transaction sees seven.",
    hinglish:
      "Repeatable Read se phir chalao. Pehla query commit se pehle tha, toh doosra normal SELECT ab bhi baarah dekhta hai. Nayi transaction ko saat dikhega.",
    code: query,
  },
  {
    name: "Rollback",
    title: "Nothing publishes the pending version",
    seconds: 9,
    en: "If the writer rolls back, both levels see twelve again and the fresh transaction sees twelve too. BEGIN alone did not take the earlier snapshot.",
    hinglish:
      "Writer rollback kare toh dono levels phir baarah dekhte hain. Nayi transaction ko bhi baarah dikhta hai. Sirf BEGIN se pehla snapshot nahi bana.",
    code: "ROLLBACK;",
  },
];
const filmScenes: readonly Scene[] = [
  { ...initialScene, step: 1 },
  { ...initialScene, step: 2 },
  { ...initialScene, step: 4 },
  { level: "repeatable-read", action: "commit", step: 4 },
  { ...initialScene, action: "rollback", step: 5 },
];

export function IsolationFilm({
  initial,
  quick,
  onPosition,
  onExplore,
  onRecall,
}: {
  initial: Position | null;
  quick: boolean;
  onPosition: (p: Position) => void;
  onExplore: () => void;
  onRecall: () => void;
}) {
  const chapter = initial
    ? filmScenes.findIndex((scene) => {
        const bookmark = position(scene);
        return (
          bookmark.scenario === initial.scenario &&
          bookmark.frame === initial.frame
        );
      })
    : -1;
  if (quick)
    return (
      <QuickSheet
        title="Snapshot timing at a glance"
        visual={<VisibilityBoard scene={filmScenes[3]} />}
        distinctions={[
          [
            "Read Committed",
            "Each ordinary read statement obtains its own snapshot. A later read can see a new commit.",
          ],
          [
            "Repeatable Read",
            "The first relevant statement takes the snapshot. Later ordinary reads in that transaction reuse it.",
          ],
          [
            "Rollback and fresh reads",
            "Rollback never publishes the pending version. A new transaction after commit sees the committed value.",
          ],
        ]}
        next={
          <button className="primary-btn" onClick={onRecall}>
            Try independent recall
          </button>
        }
      />
    );
  return (
    <WatchFilm
      title={title}
      subject="PostgreSQL 17 · Snapshot visibility"
      video={{title:"Recorded comparison · Two transaction snapshots",asset:snapshotFilm,captions:snapshotCaptions,
        credit:"CareerOS · Silent 16-second replay of observed PostgreSQL 17 fixture results.",license:"MIT license",licenseUrl:mediaLicense,
        transcript:"In each run a reader sees 12. A second connection changes the quantity to 7. Until commit the reader still sees 12. After commit a new SELECT at Read Committed sees 7. At Repeatable Read the original snapshot still returns 12. A new reader transaction sees 7 at both levels."}}
      chapters={film}
      initialChapter={Math.max(0, chapter)}
      showCode
      onChapter={(index) => onPosition(position(filmScenes[index]))}
      visual={(index, progress, reduced) => (
        <VisibilityBoard
          scene={filmScenes[index]}
          progress={reduced ? 1 : progress}
        />
      )}
      ending={
        <button className="primary-btn" onClick={onExplore}>
          Compare both transactions
        </button>
      }
    />
  );
}
