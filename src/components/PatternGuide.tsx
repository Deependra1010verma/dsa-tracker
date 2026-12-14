import { useState } from "react";
import type { Guide } from "../api/dsaChallenge/mixed";
import { api } from "../utils/storageUtils";

type Task = {
  id: string;
  title: string;
  set: string;
  info: { primary: string; status: string; identity?: string };
};
export function PatternGuide({
  family,
  onOpen,
}: {
  family: string;
  onOpen?: (id: string) => void;
}) {
  const [guide, set] = useState<Guide>();
  const [tasks, show] = useState<Task[]>([]);
  const [failure, fail] = useState(false);
  async function load() {
    fail(false);
    try {
      const [list, items] = await Promise.all([
        api<Guide[]>("/api/dsa-evidence/mixed/guides"),
        onOpen
          ? api<{ members: Task[] }>(
              "/api/dsa-evidence/pattern?name=" + encodeURIComponent(family),
            )
          : null,
      ]);
      const guide = list.find((g) => g.family === family);
      if (!guide) throw Error();
      set(guide);
      show(
        items?.members
          .filter(
            (t) =>
              t.info.status === "reviewed" &&
              !t.info.identity &&
              t.info.primary === family,
          )
          .sort((a, b) => a.set.localeCompare(b.set))
          .slice(0, 3) ?? [],
      );
    } catch {
      fail(true);
    }
  }
  return (
    <details
      className="pattern-guide"
      onToggle={(event) => {
        if (event.currentTarget.open && !guide) void load();
      }}
    >
      <summary>Guided practice · {family}</summary>
      {failure ? (
        <button onClick={load}>Retry lesson</button>
      ) : !guide ? (
        <p role="status">Opening lesson…</p>
      ) : (
        <>
          <p>{guide.lesson}</p>
          <p>
            <strong>Try it first</strong> · {guide.example}
          </p>
          <details>
            <summary>Trace the example</summary>
            <p>{guide.answer}</p>
          </details>
          <p>
            <strong>Explain aloud</strong> · {guide.interview}
          </p>
          {tasks.length > 0 && (
            <>
              <p>
                Practice on the provider. Open one placement and keep this
                workspace tab for Quick log.
              </p>
              {tasks.map((t) => (
                <button
                  key={t.id}
                  className="secondary-btn"
                  onClick={() => onOpen?.(t.id)}
                >
                  {t.title} · {t.set}
                </button>
              ))}
            </>
          )}
          <p>
            Guided examples are for learning. You can check yourself later in a
            shuffled round.
          </p>
        </>
      )}
    </details>
  );
}
