// Only the exact public question projection fingerprinted by the web build is
// eligible. Never persist arbitrary API responses, credentials or learner data.
const store = "catalog";
const limit = 2 * 1024 * 1024;

async function matches(body: string, digest: string) {
  if (typeof body !== "string" || body.length > limit) return false;
  const bytes = new TextEncoder().encode(body);
  if (bytes.length > limit) return false;
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("") === digest;
}

function access(write?: { digest: string; body: string }) {
  return new Promise<typeof write>((resolve, reject) => {
    const open = indexedDB.open("careeros-public", 1);
    open.onupgradeneeded = () => open.result.createObjectStore(store);
    open.onblocked = open.onerror = () => resolve(undefined);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction(store, write ? "readwrite" : "readonly");
        const bucket = tx.objectStore(store);
        const op = write ? bucket.put(write, "current") : bucket.get("current");
        tx.oncomplete = () => resolve(write ? undefined : op.result);
        tx.onabort = () => resolve(undefined);
      } catch (error) { reject(error); }
      finally { db.close(); }
    };
  });
}

export async function publicCatalog<T>(load: () => Promise<T>, signal: AbortSignal): Promise<T> {
  const digest = import.meta.env?.CAREEROS_CATALOG_HASH;
  if (!digest) return load();
  try {
    const hit = await Promise.race([access(), new Promise<undefined>(done => setTimeout(done, 80))]);
    if (hit && hit.digest === digest && await matches(hit.body, digest)) return JSON.parse(hit.body);
  } catch { /* Storage may be disabled or corrupt. */ }
  signal.throwIfAborted();
  const value = await load();
  void (async () => {
    const body = JSON.stringify(value);
    if (await matches(body, digest)) await access({ digest, body });
  })().catch(() => { /* Quota and version errors leave session reads intact. */ });
  return value;
}
