import { splitView } from "../../utils/splitView";
import {  Suspense, useState } from "react";
import { tasks, paths } from "../../api/postgres/contract";
const Workspace = splitView(() => import("./Workspace"));
export function SqlLaunch({
  topic,
  question,
  only,
  onReturn,
}: {
  topic?: string;
  question?: string;
  only?: string;
  onReturn?: () => void;
}) {
  const [id, pick] = useState("");
  const choices = tasks.filter(
    (t) =>
      !paths.some((p) => p.slice(1).includes(t.id)) &&
      (only
        ? t.id === only
        : question
          ? t.question === question.replace(/\/debug$/, "/write")
          : topic === t.topic),
  );
  if (!choices.length) return null;
  return (
    <div className="coding-link">
      <button onClick={() => pick(choices[0].id)}>
        Open SQL workspace{only ? " · " + choices[0].title : ""}
      </button>
      {choices.length > 1 && (
        <details>
          <summary>Related SQL problems</summary>
          {choices.slice(1).map((t) => (
            <p key={t.id}>
              <button onClick={() => pick(t.id)}>{t.title}</button>
            </p>
          ))}
        </details>
      )}
      {id && (
        <Suspense fallback={<span>Opening SQL…</span>}>
          <Workspace
            key={id}
            id={id}
            pick={pick}
            close={() => {
              pick("");
              onReturn?.();
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
