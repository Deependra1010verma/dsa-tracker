import { useState } from "react";
import type { Decision } from "../api/career/adaptive";
import { api } from "../utils/storageUtils";
// Fetch only when asked. These entry points keep their native filters and calendars.
export function PlanLink() {
  const [plan, set] = useState<Decision>(),
    [failed, fail] = useState(false);
  return (
    <details
      className="plan-link"
      onToggle={(e) => {
        if (!e.currentTarget.open) return;
        set(undefined);
        fail(false);
        api<{ decision: Decision }>("/api/career/home")
          .then((v) => set(v.decision))
          .catch(() => fail(true));
      }}
    >
      <summary>Today’s priority</summary>
      {failed ? (
        <a href="#home">Retry from Today</a>
      ) : !plan ? (
        <p role="status">Checking your plan…</p>
      ) : plan.plan.length ? (
        <p>
          <a href={plan.plan[0].card || plan.plan[0].recovery ? "#home" : plan.plan[0].href}>
            {plan.plan[0].title}
          </a>{" "}
          · {plan.plan[0].minutes} min · {plan.plan[0].reason} {plan.plan[0].finish}
        </p>
      ) : (
        <p>No activity fits the remaining time.</p>
      )}
    </details>
  );
}
