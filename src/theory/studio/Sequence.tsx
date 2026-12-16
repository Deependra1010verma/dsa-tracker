// One message per narration cue. A return arrow locates the observer.
export function Sequence({
  actors,
  steps,
  i,
  u,
}: {
  actors: string[];
  steps: string[];
  i: number;
  u: number;
}) {
  const x = (n: number) => 86 + 186 * n;
  return (
    <>
      {actors.map((actor, n) => (
        <g key={actor}>
          <path d={`M${x(n)} 39 V237`} stroke="#8498ac" strokeDasharray="4 5" />
          <rect
            x={x(n) - 81}
            y={4}
            width={162}
            height={34}
            rx={9}
            fill="#203953"
          />
          <text x={x(n)} y={27} textAnchor="middle" fontSize={18} fill="#fff">
            {actor}
          </text>
        </g>
      ))}
      {steps.slice(0, i + 1).map((s, j) => {
        const a = x(+s[0]),
          b = x(+s[1]),
          d = Math.sign(b - a),
          y = 74 + 39 * j;
        const color = j === i ? "#ffce78" : "#83e7d6";
        return (
          <g key={j}>
            <path
              d={`M${a} ${y} H${b} l${-9 * d} -5 m0 10 l${9 * d} -5`}
              stroke={color}
              strokeWidth="2"
              fill="none"
            />
            <rect
              x={(a + b) / 2 - 80}
              y={y - 25}
              width="160"
              height="22"
              rx="6"
              fill="#132437"
            />
            <text
              x={(a + b) / 2}
              y={y - 8}
              textAnchor="middle"
              fill={color}
              fontSize={17}
            >
              {s.slice(3)}
            </text>
            <circle
              cx={a + (b - a) * (i === j ? u : 1)}
              cy={y}
              r="5"
              fill={color}
            />
          </g>
        );
      })}
    </>
  );
}
