import { useState, type KeyboardEvent } from "react";
type Lane = 0 | 1 | 2;
type Frame = [Lane, Lane, string, string, string];
type Props = {
  kind: "bars" | "route" | "chain" | "history" | "queue";
  actors: [string, string, string];
  frames: [Frame, Frame, Frame, Frame, Frame];
  i: number;
  u: number;
};
const gold = "#ffca75",
  teal = "#72ecd3",
  white = "#f4f7ff";
const title = (
  x: number,
  y: number,
  text: string,
  color = white,
  size = 19,
) => (
  <text
    x={x}
    y={y}
    textAnchor="middle"
    fill={color}
    fontSize={size}
    fontWeight="600"
  >
    {text}
  </text>
);

export function Architecture(props: Props) {
  const [selected, select] = useState<number>();
  const { actors, frames, i } = props;
  const history =
    selected === undefined
      ? []
      : frames.slice(0, i + 1).map((row) => row[selected + 2]);
  function inspect(n: number) {
    const toggle = () => select(selected === n ? undefined : n);
    return {
      role: "button",
      tabIndex: 0,
      "aria-pressed": selected === n,
      onClick: toggle,
      onKeyDown: (event: KeyboardEvent<SVGGElement>) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggle();
        }
      },
    };
  }
  return (
    <>
      <svg
        viewBox="0 0 544 246"
        role="group"
        aria-label="Interactive diagram"
        className="trace-scene"
      >
        <Picture {...props} inspect={inspect} />
      </svg>
      <div className="trace-history" aria-live="polite">
        {selected === undefined ? (
          "Select a label to trace its changes."
        ) : (
          <>
            <strong>{actors[selected]}</strong>
            {" · "}
            {history.join(" → ")}
          </>
        )}
      </div>
    </>
  );
}
// Numbers share one scale across the entire chapter sequence, even when demand falls.
function Picture({
  kind,
  actors,
  frames,
  i,
  u,
  inspect,
}: Props & { inspect: (n: number) => React.SVGProps<SVGGElement> }) {
  const [from, to, ...values] = frames[i];
  const before = frames[Math.max(0, i - 1)].slice(2);
  const visible = (n: number) =>
    String(i === 0 || u >= 0.58 ? values[n] : before[n]);
  if (kind === "bars" || kind === "queue") {
    const limit = Math.max(
      1,
      ...frames.flatMap((row) => row.slice(2).map(Number)),
    );
    return (
      <>
        {actors.map((name, n) => {
          const v =
            (i === 0 ? 0 : Number(before[n])) * (1 - u) + Number(values[n]) * u;
          const width = (488 * v) / limit;
          const y = 16 + 76 * n;
          const color = n === to ? gold : n === from ? teal : "#b4bafc";
          return (
            <g key={name} {...inspect(n)}>
              <rect
                x="12"
                y={y - 4}
                width="520"
                height="67"
                fill="transparent"
              />
              <text x="20" y={y + 23} fontSize="20" fill={n === to ? gold : white} opacity={n === to ? 0.72 + 0.28 * u : 1}>
                {name}
              </text>
              <text
                x="522"
                y={y + 25}
                textAnchor="end"
                fill={color}
                fontWeight="700"
                fontSize="24"
              >
                {visible(n)}
              </text>
              <rect
                x="20"
                y={y + 34}
                width="488"
                height="18"
                rx="6"
                fill="#354860"
              />
              {kind === "bars" ? (
                <rect
                  x="20"
                  y={y + 34}
                  width={width}
                  height="18"
                  rx="6"
                  fill={color}
                />
              ) : (
                Array.from({ length: Math.min(24, limit) }, (_, j) => {
                  const unit = 488 / Math.min(24, limit);
                  return (
                    <rect
                      key={j}
                      x={20 + unit * j}
                      y={y + 34}
                      width={Math.max(0, Math.min(unit - 3, width - unit * j))}
                      height="18"
                      rx="3"
                      fill={color}
                    />
                  );
                })
              )}
            </g>
          );
        })}
      </>
    );
  }
  if (kind === "history") {
    return (
      <>
        {actors.map((name, n) => (
          <g key={name} {...inspect(n)}>
            <rect
              x={10 + 184 * n}
              y="3"
              width="156"
              height="240"
              fill="transparent"
            />
            {title(88 + 184 * n, 24, name, teal, 18)}
            {frames.slice(0, i + 1).map((frame, j) => {
              const changed = !j || frame[n + 2] !== frames[j - 1][n + 2];
              return (
                <g key={j} opacity={j === i ? 0.3 + 0.7 * u : 1}>
                  <rect
                    x={10 + 184 * n}
                    y={35 + 42 * j}
                    width="156"
                    height="36"
                    rx="7"
                    fill={changed ? "#29415c" : "#192a3d"}
                  />
                  {title(
                    88 + 184 * n,
                    60 + 42 * j,
                    String(frame[n + 2]),
                    changed ? gold : white,
                    17,
                  )}
                </g>
              );
            })}
          </g>
        ))}
      </>
    );
  }
  const points =
    kind === "route"
      ? [
          [96, 123],
          [441, 60],
          [441, 187],
        ]
      : [
          [90, 124],
          [272, 124],
          [454, 124],
        ];
  const [sx, sy] = points[from],
    [ex, ey] = points[to];
  const midY =
    kind === "chain"
      ? Math.abs(to - from) === 2
        ? 300
        : 0
      : sx === ex
        ? sy
        : ey;
  const midX = sx === ex ? 210 : (sx + ex) / 2;
  const bezier = (s: number, m: number, e: number) =>
    s * (1 - u) ** 2 + 2 * m * u * (1 - u) + e * u * u;
  return (
    <>
      {kind === "route" && (
        <path
          d="M441 60 L96 123 L441 187"
          fill="none"
          stroke="#677891"
          strokeWidth="3"
          strokeDasharray="6 6"
        />
      )}
      <path
        d={`M${sx} ${sy} Q${midX} ${midY} ${ex} ${ey}`}
        stroke={teal}
        strokeWidth="3"
        fill="none"
      />
      {points.map(([x, y], n) => (
        <g key={actors[n]} {...inspect(n)}>
          <rect
            x={x - 79}
            y={y - 41}
            width="158"
            height="82"
            rx="14"
            fill="#172b41"
            stroke={to === n ? gold : from === n ? teal : "#8090aa"}
            strokeWidth="2"
          />
          {title(x, y - 9, actors[n], white, 18)}
          {title(x, y + 22, visible(n), to === n ? gold : teal, 19)}
        </g>
      ))}
      <circle
        pointerEvents="none"
        cx={bezier(sx, midX, ex)}
        cy={bezier(sy, midY, ey)}
        r={9 * Math.sin(Math.PI * u)}
        fill={gold}
      />
      {title(
        272,
        kind === "route" ? 236 : 25,
        actors[from] + " → " + actors[to],
        gold,
        17,
      )}
    </>
  );
}
