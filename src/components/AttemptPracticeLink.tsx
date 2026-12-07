import { useState } from "react";
import type { Attempt } from "../api/attempt";
import type { EvidenceInput } from "../api/attemptEvidence";
import { safeWebUrl } from "../api/webUrl";
import { draftSlot, readLocal, writeLocal } from "../utils/drafts";
import { api } from "../utils/storageUtils";

export function AttemptPracticeLink({ problemId, attempt, url, onUpdate }: {
  problemId: string; attempt: Attempt; url: string; onUpdate: (attempt: Attempt) => void;
}) {
  const href = safeWebUrl(url);
  const slot = draftSlot("practice-link:" + problemId + ":" + attempt.id);
  const [pending, setPending] = useState(() => readLocal<EvidenceInput>(slot));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  async function record() {
    if (saving) return;
    const operationId = crypto.randomUUID();
    const input = readLocal<EvidenceInput>(slot) ?? pending ?? {
      version: 1, kind: "practice-link-requested", operationId, eventId: operationId,
    };
    const retained = writeLocal(slot, input);
    setPending(input);
    setSaving(true);
    setFailed(false);
    setMessage("Recording link request…");
    try {
      const result = await api<{ attempt: Attempt }>("/api/problems/" + encodeURIComponent(problemId) + "/attempts/" + attempt.id + "/evidence", {
        method: "POST", body: JSON.stringify(input),
      });
      onUpdate(result.attempt);
      writeLocal(slot);
      setPending(undefined);
      setMessage("Link request recorded.");
    } catch (cause) {
      setFailed(true);
      const error = cause instanceof Error ? cause.message : "The workspace could not confirm the link request.";
      setMessage(retained ? error : error + " Keep this page open to retry.");
    } finally {
      setSaving(false);
    }
  }
  return <div className="notebook-tools">
    {href && <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => void record()}>Open external problem from this attempt</a>}
    {pending && !saving && <button type="button" onClick={() => void record()}>Retry link report</button>}
    {message && <small role={failed ? "alert" : "status"}>{message}</small>}
  </div>;
}
