import { splitView } from "../../utils/splitView";
import { localKey } from "../../utils/drafts";
import {  Suspense, useState } from "react";
import { browserChains, isBrowser } from "../../api/browser/catalog";
import { bootChains, isBoot } from "../../api/boot/catalog";
import { chains, isOrm } from "../../api/persistence/catalog";
import { allPilots as pilots, type Code } from "../../api/execution/contract";
const Lab = splitView(() => import("./Lab"));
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
  const slot = localKey("browser:" + location.hash + ":" + (only ?? question ?? topic));
  const [id, setOpen] = useState<Code | undefined>(() =>
    history.state?.browserSlot === slot ? history.state.exercise : undefined,
  );
  function open(next?: Code) {
    if ((next && isBrowser(next)) || (!next && id && isBrowser(id))) {
      history.replaceState(
        { ...history.state, browserSlot: next ? slot : undefined, exercise: next, file: undefined },
        "",
      );
    }
    setOpen(next);
  }
  const params = new URLSearchParams(location.hash.split("?")[1]);
  const specific = question && params.get("id") === question ? params.get("exercise") : null;
  const choices = pilots.filter(([key, subject, link]) => {
    if (only) return key === only;
    if(link.startsWith("fde/"))return false;
    if (specific && isBrowser(key) && pilots.some(([id, , q]) => id === specific && q === question))
      return key === specific;
    if (question?.startsWith("jdbc@1/") || question?.startsWith("spring-receipt@1/")) return link === question;
    if ([...chains, ...bootChains, ...browserChains].some((c) => c[1] === key || c[2] === key))
      return false;
    if (key.startsWith("change-") || key.startsWith("review-")) return false;
    if (question === "external/v1/spring:idempotency") return key === "web-idempotency";
    if (question && isBrowser(key))
      return link === question.replace(/^(ui-.+)\/debug$/, "$1/write");
    if (question) return link === question.replace(/^(pattern-.+)\/debug$/, "$1/write");
    if (/^(foundation|java)-/.test(key)) return false;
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
          {isBrowser(choices[0][0])
            ? "Browser workspace"
            : isBoot(choices[0][0])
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
            {isBrowser(key)
              ? "Open browser lab"
              : isBoot(key)
                ? "Run Spring Boot"
                : key.startsWith("orm-jdbc")
                  ? "Open JDBC workspace"
                  : isOrm(key)
                  ? "Run Hibernate"
                  : "Code in Java"}{" "}
            · {name}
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
