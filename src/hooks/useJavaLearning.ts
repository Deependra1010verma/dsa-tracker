import { useCallback, useEffect, useState } from "react";
import type { LearningReference } from "../api/learning/identity";
import type { AttemptInput, LearningRecord, ReviewInput } from "../api/learning/record";
import { api } from "../utils/storageUtils";

function newest<T extends { version: number }>(previous: T | null | undefined, next: T | null) {
  return previous && (!next || previous.version > next.version) ? previous : next;
}
export function useJavaLearning(ref: LearningReference, refreshKey: number) {
  const route = "/api/learning/" + ref;
  const [record, setRecord] = useState<LearningRecord | null>();
  const [error, setError] = useState("");
  const accept = useCallback((next: LearningRecord | null) => {
    setRecord((previous) => newest(previous, next));
    setError("");
  }, []);
  const reload = useCallback(async () => {
    try {
      accept((await api<{ record: LearningRecord | null }>(route)).record);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Learning history is unavailable."); }
  }, [accept, route]);
  useEffect(() => {
    void reload();
    const refresh = () => void reload();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [reload, refreshKey]);
  async function submit(kind: "attempt" | "review", input: AttemptInput | ReviewInput) {
    const result = await api<{ record: LearningRecord }>(route + "/" + kind, {
      method: "POST", body: JSON.stringify(input),
    });
    accept(result.record);
    return result.record;
  }
  return { record, error, reload, submit };
}
