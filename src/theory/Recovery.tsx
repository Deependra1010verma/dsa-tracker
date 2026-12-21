import { useEffect, useState } from "react";
import type { Recovery } from "../api/learning/recovery";
import { localKey } from "../utils/drafts";
type Trail = Recovery & { back: string[] };
const key = () => localKey("guided-return-v2");
let fallback: { scope: string; trail?: Trail } | undefined;
function store(trail?: Trail) {
  fallback = { scope: key(), trail };
  try {
    if (trail) sessionStorage.setItem(key(), JSON.stringify(trail));
    else sessionStorage.removeItem(key());
  } catch {
    /* keep the current tab usable */
  }
}
export function trailFor(hash: string): Trail | undefined {
  if (!hash.endsWith("/reference")) return;
  try {
    const r: Trail =
      fallback?.scope === key()
        ? fallback.trail
        : JSON.parse(sessionStorage.getItem(key()) ?? "null");
    if (
      r?.origin.startsWith("#learn/") &&
      !r.origin.endsWith("/reference") &&
      r.steps.every((x) => x.startsWith("#learn/") && x.endsWith("/reference")) &&
      (r.steps.includes(hash) || r.back.includes(hash))
    )
      return r;
  } catch {
    return;
  }
}
export function beginRecovery(r: Recovery) {
  store({ ...r, back: [] });
  location.hash = r.steps[0];
}
export function RecoveryBar({ hash }: { hash: string }) {
  const r = trailFor(hash);
  const [returning, set] = useState(false);
  const finish = () => {
    if (r) {
      store();
      location.hash = r.origin;
    }
  };
  useEffect(() => {
    if (!r) return;
    function follow(event: MouseEvent) {
      const link = (event.target as Element)?.closest<HTMLAnchorElement>("a");
      if (
        !r ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        link?.target ||
        !link?.hash.startsWith("#learn/") ||
        !link.hash.endsWith("/reference")
      )
        return;
      const path = r.steps.includes(hash) ? [hash] : r.back.slice(0, r.back.indexOf(hash) + 1);
      if (!r.steps.includes(link.hash) && !path.includes(link.hash) && path.length < 6)
        store({ ...r, back: [...path, link.hash] });
    }
    const matched = () => {
      if (hash === r.steps.at(-1) && location.hash === hash) set(true);
    };
    document.addEventListener("click", follow, true);
    window.addEventListener("recovery-matched", matched);
    return () => {
      document.removeEventListener("click", follow, true);
      window.removeEventListener("recovery-matched", matched);
    };
  }, [hash, r]);
  useEffect(() => {
    if (!returning) return;
    const timer = setTimeout(() => {
      if (location.hash === hash) finish();
    }, 15000);
    return () => clearTimeout(timer);
  }, [returning, hash]);
  if (!r) return null;
  const index = r.steps.indexOf(hash);
  const next = index < 0 ? r.back[r.back.indexOf(hash) - 1] : r.steps[index + 1];
  return (
    <div className="course-return">
      <p>{r.question}</p>
      <small>
        {index < 0
          ? "Related reference"
          : "Guided recovery · " + (index + 1) + " of " + r.steps.length}
      </small>
      {returning && (
        <p role="status">
          Independent check matched. Returning in 15 seconds.{" "}
          <button onClick={() => set(false)}>Stay here</button>
        </p>
      )}
      <p>
        {next?.startsWith("#learn/") && (
          <a href={next}>
            {index < 0
              ? "Back one step"
              : next.includes("/transfer")
                ? "Try independent verification"
                : next.includes("/trace")
                  ? "Trace the example"
                  : "Practice a variation"}{" "}
            →
          </a>
        )}{" "}
        <button onClick={finish}>Return to original step</button>
      </p>
    </div>
  );
}
