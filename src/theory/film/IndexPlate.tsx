import { useSyncExternalStore } from "react";
import { Archive } from "./CoverArt";
import { chapters } from "./indexStory";
import { leaves, queries, root, table, tableIds, trace } from "../indexes/tree";
const ink = "#24352f",
  paper = "#fff9db",
  coral = "#b8442e",
  teal = "#286455";
const point = trace(queries.hit.query, "index"),
  range = trace(queries.range.query, "index");
const scan = trace(queries.hit.query, "table");

function subscribeSize(listener: () => void) {
  const media = matchMedia("(max-width: 620px)");
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
function Sheet({
  x,
  y,
  name,
  keys,
  active = false,
  matches = [],
  scale = 1,
}: {
  x: number;
  y: number;
  scale?: number;
  name: string;
  keys: readonly number[];
  active?: boolean;
  matches?: readonly number[];
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="4" y="5" width="138" height="76" rx="5" fill="#bdb29a" />
      <rect
        width="138"
        height="76"
        rx="5"
        fill={active ? "#ffe9a5" : paper}
        stroke={active ? coral : ink}
        strokeWidth={active ? 3 : 1.6}
      />
      <text x="12" y="22" className="plate-mono" fontSize="15">
        {name}
      </text>
      <path d="M12 30h114" stroke="#a99b82" />
      {keys.map((key, i) => (
        <g key={key} transform={`translate(${12 + i * 30} 39)`}>
          {matches.includes(key) && (
            <rect width="26" height="25" rx="3" fill={teal} />
          )}
          <text
            x="13"
            y="19"
            textAnchor="middle"
            fontSize="18"
            fill={matches.includes(key) ? "#fff" : ink}
          >
            {key}
          </text>
        </g>
      ))}
    </g>
  );
}
export function IndexPlate({
  chapter,
  progress,
  still = false,
}: {
  chapter: number;
  progress: number;
  still?: boolean;
}) {
  const compact = useSyncExternalStore(
    subscribeSize,
    () => matchMedia("(max-width: 620px)").matches,
  );
  const width = compact ? 384 : 640;
  const mid = width / 2;
  const fraction = still ? 1 : Math.min(1, progress);
  const scanStep = Math.min(3, Math.floor(fraction * 4));
  const routing = chapter >= 2 && chapter <= 4;
  const multi = chapter === 4;
  const trail = multi ? range : point;
  const pageStep =
    chapter === 2
      ? Number(fraction >= 0.76)
      : chapter === 3
        ? 1
        : Math.min(3, Math.floor(fraction * 4));
  const reached = trail.visits.slice(0, pageStep + 1);
  const active = reached.at(-1)?.page;
  const current = multi ? 0 : 2;
  const x = compact ? [60, 192, 324] : [89, 320, 551];
  const cardScale = compact ? 0.79 : 1;
  return (
    <svg
      className="index-plate"
      viewBox={`0 0 ${width} 275`}
      role="img"
      aria-label={chapters[chapter].title + ". " + chapters[chapter].en}
    >
      <rect
        width={width}
        height="275"
        fill={chapter === 0 ? "#ecaa63" : "#f0ead7"}
      />
      {chapter === 0 ? (
        <>
          <g
            transform={
              compact
                ? "translate(95 48) scale(.86)"
                : "translate(214 -25) scale(1.35)"
            }
          >
            <Archive reveal={Math.min(1, fraction * 2)} />
          </g>
          <g fill={ink}>
            <text
              x="28"
              y={compact ? 44 : 69}
              fontSize="16"
              className="plate-mono"
            >
              SUPPORT DESK
            </text>
            <text x="25" y={compact ? 91 : 129} fontSize={compact ? 34 : 48}>
              Find order
            </text>
            <text
              x="26"
              y={compact ? 150 : 204}
              fontSize={compact ? 63 : 80}
              fontStyle="italic"
            >
              73.
            </text>
          </g>
        </>
      ) : chapter === 1 ? (
        <>
          <text x="28" y="46" fontSize="24">
            Table pages in storage order
          </text>
          <path d="M80 161H352" stroke="#968c78" strokeWidth="2" />
          {tableIds.map((id, i) => (
            <Sheet
              key={id}
              x={compact ? 36 + (i % 2) * 174 : 17 + i * 156}
              y={compact ? 59 + Math.floor(i / 2) * 83 : 100}
              name={id}
              keys={table[id]}
              active={scanStep === i}
              matches={scanStep >= i ? scan.visits[i].matches : []}
            />
          ))}
          <path
            d={`M25 ${compact ? 234 : 201}h${18 + fraction * (width - 65)}`}
            stroke={coral}
            strokeWidth="4"
          />
          <text
            x="25"
            y={compact ? 260 : 243}
            className="plate-mono"
            fontSize="19"
          >
            {scanStep + 1} / 4 pages visited
          </text>
        </>
      ) : chapter === 3 ? (
        <>
          <text x="22" y="38" className="plate-mono" fontSize="17">
            SELECT order_id · match 73
          </text>
          <Sheet
            x={compact ? 15 : 72}
            y={90}
            name="L3 · LEAF"
            keys={leaves.L3.rows.map((row) => row.key)}
            active
            matches={[73]}
          />
          <path
            d={`M${compact ? 157 : 216} 130H${compact ? 216 : 393}`}
            stroke={teal}
            strokeWidth="3"
            strokeDasharray="5 4"
          />
          <circle
            cx={(compact ? 157 : 216) + fraction * (compact ? 59 : 177)}
            cy="130"
            r="7"
            fill={coral}
          />
          <Sheet
            x={compact ? 223 : 400}
            y={90}
            name="T0 · TABLE"
            keys={table.T0}
            matches={[73]}
          />
          <text x={mid} y="222" textAnchor="middle" fontSize="22">
            Row address · T0, slot 1
          </text>
          <text
            x={mid}
            y="249"
            textAnchor="middle"
            className="plate-mono"
            fontSize="15"
          >
            Pointer shown · no table visit counted
          </text>
        </>
      ) : routing ? (
        <>
          <text
            x="14"
            y="19"
            className="plate-mono"
            fontSize={compact ? 13 : 17}
          >
            {multi ? "33 ≤ order_id < 84" : "order_id = 73"}
          </text>
          {x.map((cx, i) => (
            <path
              key={cx}
              d={`M${mid} 86V112H${cx}V156`}
              fill="none"
              stroke={i === current ? teal : "#b8ae96"}
              strokeWidth={i === current ? 4 : 2}
            />
          ))}
          <g transform={`translate(${mid - 72} 22)`}>
            <rect
              width="144"
              height="66"
              rx="5"
              fill={active === "I0" ? "#ffe9a5" : paper}
              stroke={ink}
              strokeWidth="2"
            />
            <text
              x="72"
              y="24"
              fontSize="15"
              textAnchor="middle"
              className="plate-mono"
            >
              I0 · ROOT
            </text>
            <text x="72" y="52" fontSize="23" textAnchor="middle">
              {root.separators.join("   |   ")}
            </text>
          </g>
          {root.children.map((id, i) => (
            <g key={id}>
              <Sheet
                x={x[i] - 69 * cardScale}
                y={155}
                scale={cardScale}
                keys={leaves[id].rows.map((e) => e.key)}
                name={id + " · LEAF"}
                active={active === id}
                matches={reached.find((v) => v.page === id)?.matches}
              />
              {i < 2 && (
                <path
                  d={`m${x[i] + 72 * cardScale} ${compact ? 185 : 196}h${compact ? 17 : 76}m-6-5 6 5-6 5`}
                  fill="none"
                  stroke={multi ? teal : "#a99b82"}
                  strokeWidth="2.5"
                />
              )}
            </g>
          ))}
          {chapter === 2 && (
            <circle
              cx={
                mid +
                (x[2] - mid) *
                  Math.min(1, Math.max(0, (fraction - 0.14) / 0.52))
              }
              cy={
                fraction < 0.14
                  ? 88 + (fraction / 0.14) * 24
                  : fraction > 0.66
                    ? 112 + Math.min(1, (fraction - 0.66) / 0.2) * 39
                    : 112
              }
              r="7"
              fill={coral}
            />
          )}
          {multi && pageStep > 0 && (
            <circle
              cx={
                x[pageStep - 1] +
                (pageStep < 3 ? (fraction * 4 - pageStep) * (x[1] - x[0]) : 0)
              }
              cy="146"
              r="5"
              fill={coral}
            />
          )}
          <text
            x={mid}
            y="261"
            textAnchor="middle"
            fontSize="17"
            className="plate-mono"
          >
            {multi ? reached.map((v) => v.page).join(" → ") : "73 ≥ 73 → L3"}
          </text>
        </>
      ) : (
        <>
          <text x="22" y="50" fontSize={compact ? 23 : 29}>
            Two paths to the same order
          </text>
          {[scan, point].map((plan, i) => (
            <g
              key={i}
              transform={`translate(${compact ? 12 : 32} ${86 + 87 * i})`}
            >
              <text y="20" fontSize="22">
                {i ? "Index" : "Full scan"}
              </text>
              {plan.visits.map((v, j) => (
                <g
                  key={v.page}
                  transform={`translate(${compact ? 102 + 64 * j : 137 + 99 * j} 0) scale(${compact ? 0.72 : 1})`}
                >
                  <rect
                    width="80"
                    height="40"
                    rx="4"
                    fill={i ? teal : paper}
                    stroke={ink}
                  />
                  <text
                    x="40"
                    y="27"
                    textAnchor="middle"
                    fontSize="19"
                    fill={i ? "white" : ink}
                  >
                    {v.page}
                  </text>
                </g>
              ))}
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
