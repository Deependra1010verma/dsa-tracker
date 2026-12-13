import { useId } from "react";

export type Diagram = {
  labels: readonly string[];
  links?: readonly (readonly [from: number, to: number])[];
  active?: number;
  result: string;
};

function wrapNodeLabel(label: string) {
  return label.split("\n").flatMap((paragraph) => {
    const lines: string[] = [];
    for (const word of paragraph.split(/\s+/)) {
      const last = lines.length - 1;
      if (last >= 0 && lines[last].length + word.length < 21)
        lines[last] += " " + word;
      else lines.push(word);
    }
    return lines;
  });
}

export function StoryDiagram({
  diagram,
  progress = 1,
}: {
  diagram: Diagram;
  progress?: number;
}) {
  const arrow = useId();
  const { labels, links = [], active, result } = diagram;
  const coordinates = [
    [103, 70],
    [317, 70],
    [103, 175],
    [317, 175],
  ];
  return (
    <figure className="mechanism-diagram">
      <svg
        className="story-diagram"
        viewBox="0 27 420 181"
        role="img"
        aria-label={
          result +
          ". " +
          labels.join(". ") +
          ". " +
          links
            .map(([from, to]) => labels[from] + " leads to " + labels[to])
            .join(". ")
        }
      >
        <defs>
          <marker
            id={arrow}
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0 8 4 0 8Z" fill="#315c50" />
          </marker>
        </defs>
        {links.map(([from, to]) => {
          const [x1, y1] = coordinates[from];
          const [x2, y2] = coordinates[to];
          const horizontal = y1 === y2;
          const back = from > to ? -1 : 1;
          const sidestep = links.some(([a, b]) => a === to && b === from)
            ? 9 * back
            : 0;
          const startX = horizontal ? x1 + 76 * back : x1 + sidestep;
          const endX = horizontal ? x2 - 78 * back : x2 + sidestep;
          const startY = horizontal ? y1 + sidestep : y1 + 23 * back;
          const endY = horizontal ? y2 + sidestep : y2 - 26 * back;
          return (
            <g key={from + "-" + to}>
              <path
                d={`M${startX} ${startY} L${endX} ${endY}`}
                fill="none"
                stroke="#315c50"
                strokeWidth="2"
                markerEnd={`url(#${arrow})`}
              />
              {progress < 1 && (
                <circle
                  cx={startX + (endX - startX) * progress}
                  cy={startY + (endY - startY) * progress}
                  r="4"
                  fill="#a53f25"
                />
              )}
            </g>
          );
        })}
        {labels.map((label, i) => {
          const [x, y] = coordinates[i];
          const lines = wrapNodeLabel(label);
          const lineHeight = Math.min(15, 39 / lines.length);
          return (
            <g key={i}>
              <rect
                x={x - 75}
                y={y - 23}
                width="150"
                height="46"
                rx="6"
                fill={active === i ? "#ffdb8e" : "#fffaf0"}
                stroke="#315c50"
              />
              <text
                x={x}
                y={y - ((lines.length - 1) * lineHeight) / 2 + 4}
                textAnchor="middle"
                fontSize={Math.min(
                  13,
                  lineHeight,
                  232 / Math.max(...lines.map((line) => line.length)),
                )}
                fontFamily="ui-monospace, monospace"
                fill="#24352f"
              >
                {lines.map((line, j) => (
                  <tspan key={j} x={x} dy={j === 0 ? 0 : lineHeight}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption>{result}</figcaption>
    </figure>
  );
}
