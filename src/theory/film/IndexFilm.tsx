import type { Position } from "../../api/theory/contract";
import { queries, sql } from "../indexes/tree";
import { IndexPlate } from "./IndexPlate";
import { chapters, chapterFor } from "./indexStory";
import WatchFilm from "./WatchFilm";

const film = chapters.map((cue, index) => ({
  ...cue,
  code: sql(index === 4 ? queries.range.query : queries.hit.query),
}));

type Props = {
  initial: Position | null;
  quick: boolean;
  onPosition: (p: Position) => void;
  onExplore: () => void;
  onRecall: () => void;
};

export default function IndexFilm({ quick, onRecall, ...props }: Props) {
  if (!quick)
    return (
      <WatchFilm
        title="Finding One in a Million"
        subject="Database indexes"
        label="Indexing film"
        chapters={film}
        initialChapter={chapterFor(props.initial)}
        onChapter={(chapter) => props.onPosition(film[chapter].position)}
        visual={(chapter, progress, still) => (
          <IndexPlate chapter={chapter} progress={progress} still={still} />
        )}
        transcriptTitle="SQL and chapter transcript"
        ending={
          <button className="primary-btn" onClick={props.onExplore}>
            Investigate missing order 54
          </button>
        }
      />
    );
  return (
    <article className="index-film film-sheet">
      <p className="film-kicker">Finding One in a Million</p>
      <h2>The lookup, at a glance</h2>
      <IndexPlate chapter={5} progress={1} />
      <p>
        Order 73 takes the right-hand branch at separator 73. L3 confirms the
        key.
      </p>
      {[
        [
          "Where is the row?",
          "The leaf points to page T0, slot 1. The simulated query only returns the ID. PostgreSQL may also need the heap to check visibility.",
        ],
        [
          "How does a range continue?",
          "Start in the leaf for the lower bound. Walk right until the upper bound or the end. For [33, 84), include 73 and exclude 84.",
        ],
        [
          "What do the counters measure?",
          "A logical visit opens a page on this path. A key inspection checks one entry. Neither counter measures physical reads or elapsed time.",
        ],
      ].map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
      <button className="primary-btn" onClick={onRecall}>
        Try independent recall
      </button>
    </article>
  );
}
