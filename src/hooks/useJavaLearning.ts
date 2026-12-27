import { useCallback, useEffect, useState } from "react";
import type { LearningReference } from "../api/learning/identity";
import type { AttemptInput, LessonFeedback, LearningRecord, ReviewInput } from "../api/learning/record";
import { api } from "../utils/storageUtils";

type Reply={record: LearningRecord|null; feedback?:LessonFeedback};
function newest<T extends { version: number }>(previous: T | null | undefined, next: T | null) {
  return previous && (!next || previous.version > next.version) ? previous : next;
}
export function useJavaLearning(ref: LearningReference, refreshKey: number) {
  const route = "/api/learning/" + ref;
  const [reply, setReply] = useState<Reply>();
  const [error, setError] = useState("");
  const accept = useCallback((next: Reply) => {
    setReply(previous=>newest(previous?.record,next.record)===next.record?next:previous);
    setError("");
  }, []);
  const reload = useCallback(async () => {
    try {
      accept(await api<Reply>(route));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Learning history is unavailable."); }
  }, [accept, route]);
  useEffect(() => {
    void reload();
    const refresh = () => void reload();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [reload, refreshKey]);
  async function submit(kind: "attempt" | "review", input: AttemptInput | ReviewInput) {
    const result = await api<Reply & {record:LearningRecord}>(route + "/" + kind, {
      method: "POST", body: JSON.stringify(input),
    });
    accept(result);
    return result.record;
  }
  return { record:reply?.record, feedback:reply?.feedback, error, reload, submit };
}
