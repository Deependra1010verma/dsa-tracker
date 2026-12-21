import { useEffect, useRef, useState } from "react";
import { draftSlot, readLocal, writeLocal, localKey } from "../utils/drafts";
import { api } from "../utils/storageUtils";
import type { Roadmap } from "../api/career/contract";
type Pending = { id: string; expected: number; data: Roadmap; send: boolean; conflict?: boolean };
export function useRoadmap(mode: string, profile: Roadmap, revision: number, refresh: () => void) {
  const scope = localKey("roadmap-" + mode);
  const slot = draftSlot("roadmap-" + mode);
  const [draft, set] = useState(() => readLocal<Pending>(slot)),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const lock = useRef(false),
    attempted = useRef("");
  function keep(value?: Pending) {
    set(value);
    if (!writeLocal(slot, value)) fail("Device storage unavailable. Keep this tab open.");
  }
  const p = draft?.data ?? profile;
  function update(data: Roadmap) {
    if (lock.current || draft?.send) return;
    keep({ id: crypto.randomUUID(), expected: draft?.expected ?? revision, data, send: false });
  }
  async function submit(v: Pending) {
    if (lock.current || scope !== localKey("roadmap-" + mode)) return;
    lock.current = true;
    wait(true);
    fail("");
    keep(v);
    try {
      if (!navigator.onLine) throw Error("Offline");
      await api("/api/career", {
        method: "POST",
        body: JSON.stringify({ action: "roadmap", id: v.id, expected: v.expected, data: v.data }),
      });
      if (readLocal<Pending>(slot)?.id === v.id) keep();
      refresh();
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 409) {
        keep({ ...v, send: false, conflict: true });
        refresh();
      } else if (status === 400) {
        keep({ ...v, send: false });
        fail((e as Error).message);
      } else fail("Save unconfirmed. Your local copy will retry on reconnect or after sign-in.");
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  useEffect(() => {
    const retry = () => {
      const v = readLocal<Pending>(slot);
      if (v?.send && navigator.onLine) {
        attempted.current = v.id;
        void submit(v);
      }
    };
    if (draft?.send && attempted.current !== draft.id) retry();
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [slot, draft?.id]);
  const conflict = !!draft && !draft.send && (draft.conflict || draft.expected !== revision);
  function save(data: Roadmap) {
    if (!conflict && !draft?.send)
      void submit({ id: crypto.randomUUID(), expected: revision, data, send: true });
  }
  return {
    busy: busy || !!draft?.send || conflict,
    p,
    update,
    save,
    error,
    draft,
    conflict,
    retry: () => draft && submit(draft),
    discard: () => {
      if (!busy) keep();
    },
    replace: () => submit({ id: crypto.randomUUID(), expected: revision, data: p, send: true }),
  };
}
