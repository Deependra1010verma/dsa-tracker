// Original print-style illustrations. The archive is reused at the opening of the film.
export function Archive({ reveal = 1 }: { reveal?: number }) {
  return (
    <g stroke="#282f3d" strokeWidth="2.4" strokeLinejoin="round">
      <ellipse
        cx="219"
        cy="198"
        rx="149"
        ry="14"
        fill="#be7547"
        stroke="none"
      />
      <path d="m116 66 64-34 128 26-65 35z" fill="#ffe9ac" />
      <path d="m243 93 65-35v111l-65 32z" fill="#8b542f" />
      <path d="m116 66 127 27v108l-127-27z" fill="#ffcd7a" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={"translate(0 " + i * 31 + ")"}>
          <path
            d="m123 74 113 24v25l-113-24z"
            fill={i === 1 ? "#cc5b38" : "#f9aa66"}
          />
          <path d="m158 86 38 8v10l-38-8z" fill="#fff1c6" />
          <path d="m166 92 19 4" strokeWidth="2" />
        </g>
      ))}
      <g
        transform={`translate(${(1 - reveal) * 26} ${(1 - reveal) * -9}) rotate(${-10 * reveal} 104 130)`}
      >
        <path
          d="M36 102h115v82l-6-4-6 4-6-4-6 4-6-4-6 4-6-4-6 4-6-4-6 4-6-4-6 4-6-4-6 4-6-4-6 4-6-4-6 4-7-4Z"
          fill="#fff4cf"
        />
        <text
          x="49"
          y="120"
          stroke="none"
          fill="#583d31"
          fontSize="10"
          fontFamily="monospace"
        >
          ORDER NO.
        </text>
        <text
          x="46"
          y="155"
          stroke="none"
          fill="#26313d"
          fontSize="40"
          fontFamily="Georgia"
        >
          0073
        </text>
        <path d="M48 164h72" strokeDasharray="2 2" />
      </g>
      <g
        transform={`translate(${-12 * reveal} ${5 * reveal}) rotate(17 287 139)`}
      >
        <path d="M281 141h11v43q-5 9-11 0z" fill="#263746" />
        <circle cx="286" cy="121" r="28" fill="#b8dbd1" />
        <circle cx="286" cy="121" r="22" fill="#e2ecce" />
        <path
          d="M271 119q3-12 13-13"
          stroke="#fff9db"
          strokeWidth="4"
          fill="none"
        />
      </g>
    </g>
  );
}
export function CoverArt({
  kind,
}: {
  kind: "indexes" | "ticket" | "heap" | "network";
}) {
  const colors = {
    indexes: "#ecaa63",
    ticket: "#ecc4b1",
    heap: "#b9cebf",
    network: "#adcada",
  };
  return (
    <svg
      className="studio-art"
      style={{ backgroundColor: colors[kind] }}
      viewBox="0 0 360 220"
      aria-hidden="true"
    >
      <rect width="360" height="220" fill={colors[kind]} />
      {kind === "indexes" ? (
        <Archive />
      ) : kind === "ticket" ? (
        <g stroke="#303647" strokeWidth="3" strokeLinejoin="round">
          <path d="M21 198 221 68m-145 134L259 71" strokeWidth="4" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${40 + i * 31} ${194 - i * 20}l48 9`} />
          ))}
          <path d="m85 108 114-65 79 22v77l-118 67-75-23z" fill="#365669" />
          <path d="m85 108 75 22 118-65-79-22z" fill="#f7dcad" />
          <path d="m160 130 118-65v76l-118 68z" fill="#537987" />
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              d={`m${171 + i * 26} ${132 - i * 15} 17-10v23l-17 10z`}
              fill={i === 2 ? "#ffc768" : "#e1ece4"}
            />
          ))}
          <path d="m94 123 54 16v24l-54-15z" fill="#cde3db" />
          <circle cx="102" cy="169" r="4" fill="#ffcd79" />
          <circle cx="142" cy="181" r="4" fill="#ffcd79" />
        </g>
      ) : kind === "network" ? (
        <g stroke="#273949" strokeWidth="3" strokeLinejoin="round">
          <path d="m43 104 95 21 46-25-95-19z" fill="#f7e7c5" />
          <path d="M48 99V47l88 17v56z" fill="#385868" />
          <path d="M56 91V57l72 14v39z" fill="#d9e9d6" />
          <path
            d="M110 120q18 64 93 33t53-55"
            stroke="#385868"
            strokeDasharray="6 6"
            fill="none"
          />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={"translate(0 " + i * 23 + ")"}>
              <path d="m228 63 22-15 67 13-23 17z" fill="#f6dca9" />
              <path d="m228 63 66 15v18l-66-15z" fill="#456574" />
              <path d="m294 78 23-17v18l-23 17z" fill="#2c495e" />
              <circle cx="241" cy="74" r="2" fill="#f3cf84" />
            </g>
          ))}
          <path d="m151 139 22-11 25 13-22 12z" fill="#f5a56c" />
        </g>
      ) : (
        <g stroke="#283c3a" strokeWidth="3" strokeLinejoin="round">
          <path
            d="M70 40v44q0 25 30 25h38m46 0h41q36 0 36 31"
            strokeDasharray="6 4"
            fill="none"
          />
          <path d="m52 32 50 7v28l-50-7z" fill="#f3cf91" />
          {[
            [118, 80],
            [234, 130],
          ].map(([x, y], i) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <path d="m0 15 28-15 53 11-28 17z" fill="#f7edc9" />
              <path d="m0 15 53 13v45L0 60z" fill={i ? "#d68e68" : "#749c84"} />
              <path d="m53 28 28-17v44L53 73z" fill="#466d64" />
              <text
                x="13"
                y="49"
                fill="#172d2d"
                stroke="none"
                fontFamily="monospace"
                fontSize="17"
              >
                {i ? "B1" : "J1"}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
