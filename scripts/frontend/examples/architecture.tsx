import { useState } from "react";
const rows = [
  { id: "A", amount: 9 },
  { id: "B", amount: 20 },
  { id: "C", amount: 9 },
];
export default function Table() {
  const [q, type] = useState(""),
    [asc, toggle] = useState(true);
  const visible = rows
    .filter((r) => r.id.includes(q.toUpperCase()))
    .sort((a, b) => (a.amount - b.amount) * (asc ? 1 : -1));
  return (
    <>
      <label>
        Filter
        <input onChange={(e) => type(e.target.value)} />
      </label>
      <table>
        <caption>Receipts</caption>
        <thead>
          <tr>
            <th>Ref</th>
            <th aria-sort={asc ? "ascending" : "descending"}>
              <button onClick={() => toggle(!asc)}>Amount</button>
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.map((r) => (
            <tr key={r.id}>
              <td>{r.id}</td>
              <td>{r.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!visible.length && <p>No rows</p>}
    </>
  );
}
