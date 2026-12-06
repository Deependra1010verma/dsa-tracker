// The server supplies an opaque namespace after sign-in. Browser storage can be evicted.
let scope = "";
const volatile = new Map<string, string>();
let demo = false;
export function legacyPreference(key: string) {
  return demo ? null : localStorage.getItem(key);
}
export function setDraftScope(value: string, isDemo = false) {
  scope = value;
  demo = isDemo;
}
export function localKey(record: string) {
  return "dsa:3:" + scope + ":" + record;
}
const editor = globalThis.crypto.randomUUID();
const owned = new Map<string, string>();
const recoveredFrom = new Map<string, { key: string; raw: string }>();
export function draftSlot(record: string) {
  const prefix = localKey(record) + ":draft:";
  if (owned.has(prefix)) return owned.get(prefix)!;
  // Each mounted page writes a distinct slot, including when a browser duplicates a tab.
  const slot = prefix + editor;
  try {
    const candidates = Object.keys(localStorage).filter((k) =>
      k.startsWith(prefix),
    );
    const remembered = sessionStorage.getItem(prefix);
    candidates.sort(
      (a, b) =>
        (JSON.parse(localStorage.getItem(b)!).time ?? 0) -
        (JSON.parse(localStorage.getItem(a)!).time ?? 0),
    );
    const source =
      remembered && candidates.includes(remembered)
        ? remembered
        : candidates[0];
    if (source && source !== slot) {
      const raw = localStorage.getItem(source)!;
      localStorage.setItem(slot, raw);
      recoveredFrom.set(slot, { key: source, raw });
    }
    sessionStorage.setItem(prefix, slot);
  } catch {
    /* Volatile recovery is still available during this visit. */
  }
  owned.set(prefix, slot);
  return slot;
}
export function readLocal<T>(key: string): T | undefined {
  try {
    return JSON.parse(volatile.get(key) ?? localStorage.getItem(key) ?? "null")
      ?.value;
  } catch {
    return undefined;
  }
}
export function writeLocal(key: string, value?: unknown) {
  try {
    if (value === undefined) {
      volatile.delete(key);
      localStorage.removeItem(key);
      const source = recoveredFrom.get(key);
      if (source && localStorage.getItem(source.key) === source.raw)
        localStorage.removeItem(source.key);
      recoveredFrom.delete(key);
    } else {
      const raw = JSON.stringify({ time: Date.now(), value });
      volatile.set(key, raw);
      localStorage.setItem(key, raw);
    }
    return true;
  } catch {
    return false;
  }
}
