import { useCallback, useEffect, useState } from "react";
import type { LearningReference } from "../api/learning/identity";
import type { AttemptInput, LearningRecord, ReviewInput } from "../api/learning/record";
import { api } from "../utils/storageUtils";

type Summary = Pick<LearningRecord, "version" | "nextReviewAt">;
function newest<T extends { version: number }>(previous: T | null | undefined, next: T | null) {
  return previous && (!next || previous.version > next.version) ? previous : next;
}
export function useJavaLearning(ref: LearningReference, active: boolean) {
  const route = "/api/learning/" + ref;
  const [record, setRecord] = useState<LearningRecord | null>();
  const [summary, setSummary] = useState<Summary | null>();
  const [error, setError] = useState("");
  const accept = useCallback((next: LearningRecord | null) => {
    setRecord((previous) => newest(previous, next));
    setSummary((previous) => newest(previous, next && { version: next.version, nextReviewAt: next.nextReviewAt }));
    setError("");
  }, []);
  const reload = useCallback(async () => {
    try {
      if (active) accept((await api<{ record: LearningRecord | null }>(route)).record);
      else {
        const next = (await api<{ summary: Summary | null }>(route + "?summary=1")).summary;
        setSummary((previous) => newest(previous, next));
        setError("");
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Learning history is unavailable."); }
  }, [accept, active, route]);
  useEffect(() => {
    void reload();
    const refresh = () => void reload();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [reload]);
  async function submit(kind: "attempt" | "review", input: AttemptInput | ReviewInput) {
    const result = await api<{ record: LearningRecord }>(route + "/" + kind, {
      method: "POST", body: JSON.stringify(input),
    });
    accept(result.record);
    return result.record;
  }
  return { record, summary, error, reload, submit };
}
