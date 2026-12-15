import type { StudioRef } from "../../api/theory/javaPilot";
import { stories } from "./stories";
const ink = "#fffbf1",
  mint = "#69ebc5",
  sun = "#ffc46a",
  lilac = "#cfbbff",
  line = "#657487",
  panel = "#1d3046";
function label(
  x: number,
  y: number,
  s: string | number,
  color = ink,
  size = 19,
) {
  return (
    <text
      x={x}
      y={y}
      fill={color}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={size}
      fontWeight={600}
    >
      {s}
    </text>
  );
}
function tag(x: number, y: number, s: string | number, color = mint, w = 98) {
  return (
    <g>
      <rect
        x={x - w / 2}
        y={y - 21}
        width={w}
        height="42"
        rx="10"
        fill={panel}
        stroke={color}
        strokeWidth="2"
      />
      {label(x, y, s, color)}
    </g>
  );
}
function path(d: string, color = line) {
  return (
    <path
      d={d}
      stroke={color}
      fill="none"
      strokeWidth={3}
      strokeLinecap="round"
    />
  );
}
function dot(x: number, y: number, s: string | number, color = mint) {
  return (
    <g>
      <circle cx={x} cy={y} r="21" fill={color} />
      {label(x, y, s, "#102034", 20)}
    </g>
  );
}
function step(n: number) {
  const t = Math.max(0, Math.min(n, 1));
  return t * t * (3 - 2 * t);
}
function draw(id: StudioRef, i: number, t: number) {
  const u = step((t - 0.07) * 1.6),
    done = u > 0.88;
  switch (id) {
    case "flow.optional@1": {
      const hit = i !== 4,
        call = i === 1 || i === 2 || !hit;
      const progress = step((t - 0.42) * 2.4);
      return (
        <>
          {label(84, 35, "CACHE", mint)}
          {tag(84, 86, hit ? 80 : "empty", hit ? mint : lilac)}
          {path("M134 86 H422 M255 86 V181 H357", call ? sun : line)}
          {label(463, 35, "BILL")}
          {tag(463, 86, i >= 2 && done ? (hit ? 80 : 95) : "?", mint, 76)}
          {tag(436, 181, "fetch → 95", call ? sun : ink, 154)}
          {label(119, 181, i < 3 ? "argument" : "supplier", lilac)}
          {i === 1 && dot(255 + 96 * progress, 87 + 94 * step(t * 2), "?", sun)}
          {i === 2 && (
            <g opacity={1 - progress}>
              {dot(340 - 85 * u, 181 - 58 * progress, 95, sun)}
            </g>
          )}
          {i >= 2 &&
            !done &&
            (hit
              ? dot(151 + 247 * (i === 2 ? progress : u), 86, 80)
              : dot(
                  336 - 81 * step(t * 4) + 145 * progress,
                  181 - 95 * step((t - 0.22) * 4),
                  95,
                  sun,
                ))}
          {i === 3 && label(258, 134, "×", sun, 32)}
        </>
      );
    }
    case "flow.streams@1": {
      const early = i === 4;
      return (
        <>
          {label(104, 35, "ORDERS")}
          {label(290, 35, early ? "limit 1" : "≥ 5", sun)}
          {label(464, 35, "FIRST", mint)}
          {path("M50 114 H482 M290 114 V190")}
          {i > 0 && path("M290 63 V85 M290 144 V165", sun)}
          {tag(
            464,
            114,
            i === 3 && done ? "7" : early && done ? "empty" : "?",
            mint,
            104,
          )}
          {[9, 7, 2].map((n, k) => {
            const tested = i >= 2 && n === 2,
              chosen = i === 3 && n === 7;
            const a = tested ? (i === 3 ? 1 : step(t * 2)) : 0;
            return (
              <g key={n} opacity={early && n !== 2 ? 0.38 : 1}>
                {dot(
                  52 + 57 * k + (tested ? 124 * a : chosen ? 286 * u : 0),
                  114 +
                    (tested ? 79 * (i === 3 ? 1 : step((t - 0.46) * 2.4)) : 0),
                  n,
                  tested ? sun : chosen ? mint : lilac,
                )}
              </g>
            );
          })}
          {label(
            411,
            194,
            early ? "fails ≥ 5" : i >= 2 ? "reject" : "idle",
            sun,
          )}
        </>
      );
    }
    case "flow.creation@1": {
      const valid = i >= 3;
      return (
        <>
          {label(83, 39, "REQUEST")}
          {label(277, 39, "CONSTRUCTOR", lilac)}
          {label(471, 39, "CALLER")}
          {path("M132 114 H438")}
          {tag(83, 114, valid ? "n = 3" : "n = 0", sun)}
          <g opacity={i === 0 ? 0 : i === 1 ? u : 1}>
            <rect
              x="183"
              y="69"
              width="188"
              height="91"
              fill={panel}
              rx="16"
              stroke={lilac}
              strokeDasharray={valid ? "" : "6 5"}
            />
            {label(277, 92, "units", ink)}
            {label(
              277,
              132,
              i === 4 || (i === 3 && done) ? 3 : 0,
              valid ? mint : sun,
              30,
            )}
          </g>
          {tag(469, 114, i === 4 && done ? "p → P" : "—")}
          {i === 2 && (
            <>
              {path("M395 93 l0 42", sun)}
              {label(276, 203, "throws · no return", sun)}
            </>
          )}
          {i === 3 && !done && dot(160 + 114 * u, 130, 3)}
          {i === 4 && !done && dot(310 + 124 * u, 114, "P")}
          {i === 2 && dot(155 + 99 * u, 114 - 60 * u, "!", sun)}
          {i === 1 && label(277, 202, "default value", lilac)}
        </>
      );
    }
    case "flow.balance@1": {
      const n = i === 1 ? 5 - 8 * u : i === 3 ? 5 - 3 * u : i === 4 ? 2 : 5;
      const reject = i === 2 || i === 4;
      return (
        <>
          {label(127, 36, i === 1 ? "RAW WRITE" : "WALLET", lilac)}
          {label(435, 36, "BALANCE")}
          {tag(434, 85, Math.round(n), n < 0 ? sun : mint)}
          {path("M52 151 H498 M220 120 V186", ink)}
          <rect
            x={220 + Math.min(0, n * 46)}
            y="132"
            width={Math.abs(n) * 46}
            height="38"
            rx="5"
            fill={n < 0 ? sun : mint}
          />
          {[-3, 0, 2, 5].map((v) => (
            <g key={v}>{label(220 + 46 * v, 204, v)}</g>
          ))}
          {tag(
            125,
            85,
            i === 0
              ? "start"
              : i === 1
                ? "5 − 8"
                : i === 2
                  ? "spend 8"
                  : "spend 3",
            sun,
            139,
          )}
          {reject ? (
            <g opacity={u}>{label(283, 85, "blocked", sun)}</g>
          ) : (
            i > 0 && path("M218 85 H349 l-10 -8 M349 85 l-10 8", mint)
          )}
        </>
      );
    }
    case "flow.nulls@1": {
      return (
        <>
          {label(94, 29, "paid")}
          {label(271, 29, i === 4 ? "IS NOT TRUE" : "NOT", sun)}
          {label(452, 29, "WHERE", mint)}
          {["TRUE", "FALSE", "NULL"].map((s, k) => {
            const y = 73 + k * 62,
              shown = i > 0 && (k < 2 || i >= 2),
              keep = k === 1 || (i === 4 && k === 2);
            const a =
              i === 1 || (i === 2 && k === 2) || (i === 4 && k === 2) ? u : 1;
            return (
              <g key={s}>
                {label(23, y, "ABC"[k], lilac)}
                {path("M143 " + y + " H401")}
                {tag(94, y, s, k === 2 ? sun : ink)}
                {shown &&
                  tag(
                    94 + 177 * a,
                    y,
                    a > 0.55
                      ? k === 2 && i < 4
                        ? "unknown"
                        : keep
                          ? "TRUE"
                          : "FALSE"
                      : s,
                    k === 2 && i < 4 ? sun : lilac,
                    112,
                  )}
                {i >= 3 && (
                  <g opacity={i === 3 || k === 2 ? u : 1}>
                    {tag(452, y, keep ? "keep" : "drop", keep ? mint : sun)}
                  </g>
                )}
              </g>
            );
          })}
        </>
      );
    }
    case "flow.groups@1": {
      return (
        <>
          {label(73, 28, i === 4 ? "≥ 5" : "ROWS")}
          {label(255, 28, "SHOP")}
          {label(434, 28, i < 3 ? "SUM" : "SUM ≥ 10", mint)}
          {[77, 176].map((y, k) => (
            <g key={y}>
              {path("M131 " + y + " H414")}
              <rect
                x="183"
                y={y - 30}
                width="148"
                height="60"
                fill={panel}
                rx="12"
                stroke={k ? sun : lilac}
              />
              {label(198, y, k ? "B" : "A", k ? sun : lilac)}
              {i >= 2 && (
                <g opacity={i === 2 ? u : 1}>
                  {tag(
                    435,
                    y,
                    k ? "9" : i === 4 && done ? "6" : "10",
                    i >= 3 && (k || (i === 4 && done)) ? sun : mint,
                  )}
                  {i >= 3 &&
                    (k || i === 4) &&
                    path(
                      "M399 " + (y + 23) + " l" + 72 * u + " " + -46 * u,
                      sun,
                    )}
                </g>
              )}
            </g>
          ))}
          {[4, 6, 9].map((n, k) => {
            const a = i === 0 ? 0 : i === 1 ? u : 1;
            return (
              <g key={k} opacity={i === 4 && k === 0 ? 1 - u : 1}>
                {dot(
                  73 + (k === 1 ? 222 : 166) * a,
                  77 + k * 60 - (k === 1 ? 60 : k === 2 ? 21 : 0) * a,
                  n,
                  k === 2 ? sun : lilac,
                )}
              </g>
            );
          })}
          {i === 4 && label(79, 76, "4 out", sun)}
        </>
      );
    }
    case "flow.context@1": {
      const y = i >= 3 ? 90 + 100 * (i === 3 ? u : 1) : 90;
      return (
        <>
          {label(64, 30, "REFS")}
          {label(282, 30, "SESSION", mint)}
          {label(469, 30, "ROW")}
          <rect
            x="177"
            y="52"
            width="206"
            height="92"
            fill={panel}
            rx="14"
            stroke={mint}
          />
          {tag(468, 92, "#7", sun)}
          {label(
            460,
            196,
            (i === 0 ? 0 : i === 4 ? 2 : 1) + " SELECT",
            sun,
            16,
          )}
          {label(48, 77, "a")}
          {label(48, 128, "b")}
          {i > 0 && (
            <>
              {path(
                "M70 77 L" + (258 + 176 * (i === 1 ? 1 - u : 0)) + " " + y,
                lilac,
              )}
              {i >= 2 &&
                path(
                  "M70 128 L" +
                    (70 + 188 * (i === 2 ? u : 1)) +
                    " " +
                    (128 + (y - 128) * (i === 2 ? u : 1)),
                  lilac,
                )}
              {dot(280 + 176 * (i === 1 ? 1 - u : 0), y, "P", lilac)}
            </>
          )}
          {i >= 3 && label(196, 191, "detached", lilac, 17)}
          {i === 4 && (
            <>
              {label(48, 190, "c")}
              {path("M70 190 L135 103 H" + (434 - 176 * u), mint)}
              {dot(456 - 176 * u, 93, "Q")}
            </>
          )}
        </>
      );
    }
    case "flow.flush@1": {
      const a = i === 4 ? step(t * 3) : u,
        b = i === 4 ? step((t - 0.29) * 3) : u;
      return (
        <>
          {["OBJECT", "WRITER", "READER"].map((s, k) => {
            const x = 96 + k * 176;
            const packed =
              k === 0
                ? i === 1
                  ? done
                  : i === 2 || (i === 4 && a > 0.85)
                : k === 1
                  ? (i === 2 && done) ||
                    (i === 3 && !done) ||
                    (i === 4 && b > 0.85)
                  : i === 4 && done;
            return (
              <g key={s}>
                {label(x, 36, s, k === 2 ? sun : ink)}
                {path("M" + x + " 78 V186")}
                {tag(
                  x,
                  packed ? 89 : 178,
                  k === 0 && i === 3 ? "closed" : packed ? "packed" : "draft",
                  packed ? mint : lilac,
                  130,
                )}
              </g>
            );
          })}
          {path("M359 61 V213", i === 4 ? mint : sun)}
          {i === 1 && !done && dot(96, 177 - 88 * u, "Δ")}
          {i === 2 && !done && dot(155 + 106 * u, 89, "Δ")}
          {i === 3 && !done && dot(272, 88 + 90 * u, "×", sun)}
          {i === 4 &&
            !done &&
            dot(96 + 176 * b + 176 * step((t - 0.62) * 3), 89, "Δ")}
          {label(
            357,
            226,
            i === 4 ? "committed" : i === 3 ? "rolled back" : "isolated",
            i === 4 ? mint : sun,
            16,
          )}
        </>
      );
    }
  }
}
export function Scene({
  edition,
  i,
  progress,
  still,
}: {
  edition: StudioRef;
  i: number;
  progress: number;
  still: boolean;
}) {
  return (
    <svg
      viewBox="0 0 544 246"
      role="img"
      className="trace-scene"
      aria-label={stories[edition][i].en}
    >
      {draw(edition, i, still ? 1 : progress)}
    </svg>
  );
}
