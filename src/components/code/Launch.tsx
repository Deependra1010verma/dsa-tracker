import { lazy, Suspense, useState } from "react";
import { bootChains, isBoot } from "../../api/boot/catalog";
import { chains, isOrm } from "../../api/persistence/catalog";
import { allPilots as pilots, type Code } from "../../api/execution/contract";
const Lab = lazy(() => import("./Lab"));
export function Coding({
  only,
  topic,
  question,
  onReturn,
}: {
  onReturn?: () => void;
  only?: string;
  topic?: string;
  question?: string;
}) {
  const [id, open] = useState<Code>();
  const choices = pilots.filter(([key, subject, link]) => {
    if (only) return key === only;
    if ([...chains, ...bootChains].some((c) => c[1] === key || c[2] === key)) return false;
    if (key.startsWith("change-") || key.startsWith("review-")) return false;
    if (question === "external/v1/spring:idempotency") return key === "web-idempotency";
    if (question) return link === question.replace(/^(pattern-.+)\/debug$/, "$1/write");
    return (
      subject === topic &&
      !["transfer", "recall", "testkit", "calendar", "dispatch", "rollup"].includes(key)
    );
  });
  if (!choices.length) return null;
  return (
    <div className="coding-link">
      {choices.length > 2 ? (
        <label>
          {isBoot(choices[0][0])
            ? "Spring workspace"
            : isOrm(choices[0][0])
              ? "Persistence workspace"
              : "Java workspace"}{" "}
          <select
            aria-label="Choose implementation"
            value=""
            onChange={(e) => {
              if (e.target.value) open(e.target.value as Code);
            }}
          >
            <option value="">Choose a practical task…</option>
            {choices.map(([key, , , name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        choices.map(([key, , , name]) => (
          <button key={key} aria-haspopup="dialog" onClick={() => open(key)}>
            {isBoot(key) ? "Run Spring Boot" : isOrm(key) ? "Run Hibernate" : "Code in Java"} ·{" "}
            {name}
          </button>
        ))
      )}
      {id && (
        <Suspense fallback={<span role="status"> Opening editor…</span>}>
          <Lab
            key={id}
            id={id}
            switchTo={open}
            close={() => {
              open(undefined);
              onReturn?.();
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
