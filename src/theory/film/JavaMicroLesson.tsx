import { useState } from "react";
import { javaMicroLessons } from "./javaMicroContent";
import { QuickSheet } from "./QuickSheet";
import { StoryDiagram } from "./StoryDiagram";
import WatchFilm from "./WatchFilm";

export default function JavaMicroLesson({
  lessonRef,
  onPractice,
  onInterview,
}: {
  lessonRef: string;
  onPractice: () => void;
  onInterview: () => void;
}) {
  const lesson = javaMicroLessons[lessonRef];
  const [mode, setMode] = useState<"watch" | "quick">("watch");
  if (!lesson) return null;
  return (
    <section className="visual-lesson" aria-label="Visual micro-lesson">
      <nav aria-label="Micro-lesson modes">
        <button
          className="secondary-btn"
          aria-pressed={mode === "watch"}
          onClick={() => setMode("watch")}
        >
          Watch &amp; Learn
        </button>
        <button
          className="secondary-btn"
          aria-pressed={mode === "quick"}
          onClick={() => setMode("quick")}
        >
          Quick Revision
        </button>
        <button className="secondary-btn" onClick={onPractice}>
          Assessed practice
        </button>
        <button className="secondary-btn" onClick={onInterview}>
          Interview Mode
        </button>
      </nav>
      {mode === "watch" ? (
        <WatchFilm
          showCode
          embedded
          title={lesson.title}
          subject="Core Java · Java 21"
          chapters={lesson.chapters}
          visual={(chapter, progress, still) => (
            <StoryDiagram
              diagram={lesson.chapters[chapter].diagram}
              progress={still ? 1 : progress}
            />
          )}
          ending={
            <button className="primary-btn" onClick={() => setMode("quick")}>
              Open visual revision
            </button>
          }
        />
      ) : (
        <QuickSheet
          title={lesson.title + " · At a glance"}
          visual={<StoryDiagram diagram={lesson.chapters.at(-1)!.diagram} />}
          distinctions={lesson.summary}
        />
      )}
      <div className="film-script">
        <h3>Predict the output</h3>
        <p>{lesson.prompt}</p>
        <pre>
          <code>{lesson.source}</code>
        </pre>
        <details>
          <summary>Reveal the worked output</summary>
          <pre>
            <code>{lesson.output}</code>
          </pre>
        </details>
        <details>
          <summary>References and license</summary>
          <p>Java 21 · Original lesson under the project’s MIT license</p>
          <ul>
            {lesson.sources.map(([label, url]) => (
              <li key={url}>
                <a href={url}>{label}</a>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
}
