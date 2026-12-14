import { useEffect, useState } from "react";
import { api } from "../utils/storageUtils";
import type { MixedStatus } from "../api/dsaChallenge/mixed";

export function MixedReminder({ summary = false }: { summary?: boolean }) {
  const [result, set] = useState<MixedStatus>();
  useEffect(() => {
    let active = true;
    const refresh = () =>
      api<MixedStatus>("/api/dsa-evidence/mixed/status")
        .then((value) => {
          if (active) set(value);
        })
        .catch(() => {
          if (active) set(undefined);
        });
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, []);
  if (
    !result ||
    (!summary && (!result.due || result.done === (result.total ?? 9))) ||
    !result.done
  )
    return null;
  return (
    <div className="section-note">
      {summary && (
        <p>
          Mixed practice · first checks matched without reported help ·{" "}
          {result.matched[0]} recognition · {result.matched[1]} transfer ·{" "}
          {result.matched[2]} delayed. {result.assisted} assisted of{" "}
          {result.done} checked.
        </p>
      )}
      {result.done !== (result.total ?? 9) && result.due && (
        <p>
          Separate from problem dates ·{" "}
          {result.available ? (
            <a href="#dsa/mixed">Open delayed mixed practice</a>
          ) : (
            "Mixed practice returns " + new Date(result.due).toLocaleString()
          )}
        </p>
      )}
    </div>
  );
}
