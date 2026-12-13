import {
  jvmRef,
  networkRef,
  ticketRef,
  type Position,
} from "../../api/theory/contract";
import { episodeFilms } from "./episodeFilms";
import { QuickSheet } from "./QuickSheet";
import { StoryDiagram } from "./StoryDiagram";
import WatchFilm from "./WatchFilm";

export default function EpisodeFilm({
  id,
  title,
  subject,
  initial,
  quick,
  onPosition,
  onExplore,
  onRecall,
}: {
  id: keyof typeof episodeFilms;
  title: string;
  subject: string;
  initial: Position | null;
  quick: boolean;
  onPosition: (position: Position) => void;
  onExplore: () => void;
  onRecall: () => void;
}) {
  const { chapters, summary, experiment, comparison } = episodeFilms[id];
  const exact = chapters.findIndex(
    ({ position }) =>
      initial?.frame === position.frame && initial.scene === position.scene,
  );
  if (quick) {
    const chapter =
      id === jvmRef
        ? chapters.find((cue) => cue.position.frame === "return")!
        : chapters[chapters.length - 1];
    return (
      <QuickSheet
        title={title + " · At a glance"}
        visual={<StoryDiagram diagram={comparison ?? chapter.diagram} />}
        distinctions={summary}
        next={
          id !== ticketRef && (
            <button className="primary-btn" onClick={onRecall}>
              Try independent recall
            </button>
          )
        }
      />
    );
  }
  return (
    <WatchFilm
      showCode
      title={title}
      subject={subject}
      chapters={chapters}
      initialChapter={Math.max(exact, 0)}
      onChapter={(chapter) => onPosition(chapters[chapter].position)}
      visual={(chapter, progress, still) => (
        <StoryDiagram
          diagram={chapters[chapter].diagram}
          progress={still ? 1 : progress}
        />
      )}
      transcriptTitle={
        id === networkRef
          ? "Request and chapter transcript"
          : "Code and chapter transcript"
      }
      ending={
        <button className="primary-btn" onClick={onExplore}>
          {experiment}
        </button>
      }
    />
  );
}
