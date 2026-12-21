import { useCallback, useEffect, useRef, useState } from "react";
export default function Stream({
  load,
}: {
  load: (cursor: string) => Promise<{ ids: string[]; next: string | null }>;
}) {
  const [items, set] = useState<string[]>([]),
    [cursor, page] = useState<string | null>("first"),
    [busy, wait] = useState(false),
    [error, fail] = useState(false);
  const end = useRef<HTMLButtonElement>(null),
    pending = useRef(false);
  const more = useCallback(async () => {
    if (cursor === null || pending.current) return;
    pending.current = true;
    wait(true);
    try {
      const batch = await load(cursor);
      set((old) => Array.from(new Set([...old, ...batch.ids])));
      page(batch.next);
      fail(false);
    } catch {
      fail(true);
    } finally {
      pending.current = false;
      wait(false);
    }
  }, [load, cursor]);
  useEffect(() => {
    if (!end.current || error || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) void more();
    });
    io.observe(end.current);
    return () => io.disconnect();
  }, [more, error]);
  return (
    <>
      <ul>
        {items.map((id) => (
          <li key={id}>{id}</li>
        ))}
      </ul>
      {cursor === null ? (
        <p>End of activity</p>
      ) : (
        <button ref={end} disabled={busy} onClick={more}>
          {error ? "Retry" : "Load more"}
        </button>
      )}
    </>
  );
}
