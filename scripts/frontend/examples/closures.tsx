import { useId, useState } from "react";
export default function Cities() {
  const id = useId(),
    [q, type] = useState(""),
    [active, move] = useState(-1),
    [open, toggle] = useState(false);
  const matches = ["Bengaluru", "Berlin", "Pune"].filter((n) =>
    n.toLowerCase().startsWith(q.toLowerCase()),
  );
  function select(value: string) {
    type(value);
    move(-1);
    toggle(false);
  }
  return (
    <>
      <label>
        City
        <input
          role="combobox"
          aria-controls={id}
          aria-expanded={open}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 ? id + active : undefined}
          value={q}
          onBlur={() => toggle(false)}
          onChange={(e) => {
            type(e.target.value);
            move(-1);
            toggle(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              toggle(false);
              move(-1);
            }
            if (e.key === "Enter" && open && matches[active]) {
              e.preventDefault();
              select(matches[active]);
            }
            if (matches.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
              e.preventDefault();
              toggle(true);
              move((i) =>
                i < 0
                  ? e.key === "ArrowDown"
                    ? 0
                    : matches.length - 1
                  : (i + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length,
              );
            }
          }}
        />
      </label>
      <ul id={id} role="listbox" aria-label="Matches" hidden={!open}>
        {matches.map((n, i) => (
          <li
            key={n}
            id={id + i}
            role="option"
            aria-selected={i === active}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => select(n)}
          >
            {n}
          </li>
        ))}
      </ul>
      {open && !matches.length && <p role="status">No locations</p>}
    </>
  );
}
