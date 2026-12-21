import { useEffect, useState } from "react";
export default function Inbox({
  subscribe,
}: {
  subscribe: (receive: (id: string) => void) => () => void;
}) {
  const [ids, set] = useState<string[]>([]),
    [seen, mark] = useState(0);
  useEffect(
    () => subscribe((id) => set((old) => (old.includes(id) ? old : [...old, id]))),
    [subscribe],
  );
  return (
    <>
      <output>{ids.length - seen} unread</output>
      <button onClick={() => mark(ids.length)}>Mark read</button>
      <ul>
        {ids.map((id) => (
          <li key={id}>{id}</li>
        ))}
      </ul>
    </>
  );
}
