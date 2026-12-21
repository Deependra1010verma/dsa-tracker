import { useEffect, useState } from "react";
export default function Search({ find }: { find: (q: string, s: AbortSignal) => Promise<string> }) {
  const [q, type] = useState(""),
    [result, set] = useState("");
  useEffect(() => {
    const c = new AbortController();
    set("");
    if (!q.trim()) return;
    const t = setTimeout(async () => {
      try {
        const text = await find(q.trim(), c.signal);
        if (!c.signal.aborted) set(text);
      } catch {
        if (!c.signal.aborted) set("Search failed");
      }
    }, 200);
    return () => {
      clearTimeout(t);
      c.abort();
    };
  }, [find, q]);
  return (
    <>
      <label>
        Directory
        <input value={q} onChange={(e) => type(e.target.value)} />
      </label>
      <output>{result}</output>
    </>
  );
}
