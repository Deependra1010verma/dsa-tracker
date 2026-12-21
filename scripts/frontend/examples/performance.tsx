import { memo, useState } from "react";
const Summary = memo(function Summary({ count }: { count: number }) {
  return <output>{count} entries</output>;
});
export default function Editor() {
  const [note, set] = useState(""),
    [count, inc] = useState(0);
  return (
    <>
      <label>
        Note
        <input value={note} onChange={(e) => set(e.target.value)} />
      </label>
      <button onClick={() => inc((n) => n + 1)}>Add entry</button>
      <Summary count={count} />
    </>
  );
}
