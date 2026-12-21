import { useState } from "react";
type Entry = { id: string; text: string; children: Entry[] };
function Thread({ entry }: { entry: Entry }) {
  const [open, toggle] = useState(false);
  return (
    <li>
      {entry.children.length ? (
        <button aria-expanded={open} onClick={() => toggle(!open)}>
          {entry.text}
        </button>
      ) : (
        entry.text
      )}
      {open && (
        <ul>
          {entry.children.map((c) => (
            <Thread key={c.id} entry={c} />
          ))}
        </ul>
      )}
    </li>
  );
}
export default function Discussion() {
  return (
    <ul>
      <Thread
        entry={{
          id: "1",
          text: "Proposal",
          children: [
            { id: "2", text: "Reply", children: [{ id: "3", text: "Agreed", children: [] }] },
          ],
        }}
      />
    </ul>
  );
}
