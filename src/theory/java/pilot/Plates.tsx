import type { PilotRef } from "../../../api/theory/javaPilot";
import { stories } from "./stories";
import "./pilot.css";

const mint = "#68ecd0",
  gold = "#ffcd75",
  pale = "#f3f5ff",
  muted = "#afc0db",
  coral = "#ff9689",
  ink = "#101b32";
const ease = (x: number) =>
  (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, x)))) / 2;
const label = (
  x: number,
  y: number,
  value: string,
  color = pale,
  size = 17,
) => (
  <text
    x={x}
    y={y}
    fontSize={size}
    fill={color}
    textAnchor="middle"
    dominantBaseline="central"
  >
    {value}
  </text>
);
function tile(
  x: number,
  y: number,
  width: number,
  name: string,
  color: string,
  solid = false,
) {
  return (
    <g>
      <rect
        x={x - width / 2}
        y={y - 18}
        width={width}
        height={36}
        rx={10}
        stroke={color}
        fill={solid ? color : ink}
      />
      {label(x, y, name, solid ? ink : color)}
    </g>
  );
}
function wire(
  x: number,
  y: number,
  toX: number,
  toY: number,
  color: string,
  progress = 1,
) {
  const mid = (x + toX) / 2;
  return (
    <g stroke={color} fill="none" strokeWidth="3" strokeLinecap="round">
      <path
        d={["M", x, y, "C", mid, y, mid, toY, toX - 5, toY].join(" ")}
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - progress}
      />
      <path
        d={"M" + (toX - 11) + " " + (toY - 6) + "l7 6 -7 6"}
        opacity={progress}
      />
    </g>
  );
}
type Frame = { i: number; p: number };
function Alias({ i, p }: Frame) {
  const move = i === 3 ? p : i > 3 ? 1 : 0;
  const copied = i === 6;
  return (
    <>
      {label(85, 26, "VARIABLES", muted, 14)}
      {label(339, 26, "LIST OBJECTS", muted, 14)}
      {tile(85, 79, 128, "caller · cart", mint)}
      {wire(149, 79, 243, 79, mint)}
      <g opacity={i === 0 ? 0 : i === 5 ? 1 - p : 1}>
        {tile(85, 181, 128, copied ? "next" : "callee · p", gold)}
        {wire(149, 181, 243, 93 + 88 * move, gold, i === 1 ? p : 1)}
      </g>
      {["A", copied ? "C" : "B"].map((name, r) => (
        <g
          key={name}
          opacity={!r ? 1 : i < 3 ? 0 : i === 3 ? p : i === 5 ? 1 - p : 1}
        >
          <rect
            x={245}
            y={48 + r * 102}
            width={192}
            height={62}
            rx="14"
            fill="#213550"
            stroke={r ? gold : mint}
          />
          {label(264, 79 + r * 102, name, r ? gold : mint)}
          {(!r || copied) && (
            <g transform={"translate(0 " + r * 102 * (copied ? p : 1) + ")"}>
              {tile(315, 79, 57, "tea", pale, true)}
              {i >= 2 && (
                <g
                  opacity={i === 2 ? p : 1}
                  transform={
                    "translate(0 " + (i === 2 ? -30 * (1 - p) : 0) + ")"
                  }
                >
                  {tile(389, 79, 68, "lime", mint, true)}
                </g>
              )}
            </g>
          )}
          {r === 1 && !copied && i >= 4 && (
            <g opacity={i === 4 ? p : 1}>
              {tile(315, 181, 57, "ice", gold, true)}
            </g>
          )}
        </g>
      ))}
      {label(
        230,
        243,
        [
          "Paths show identity · no physical addresses",
          "One object · two paths",
          "Both names see the same edit",
          "Reassignment changes a single path",
          "Separate lists · separate edits",
          "A survives through cart",
          "Separate slots · same String references",
        ][i],
        muted,
        16,
      )}
    </>
  );
}
function Snapshot({ i, p }: Frame) {
  const split = i < 3 ? 0 : i === 3 ? p : 1;
  const frozen = i < 5 ? 0 : i === 5 ? p : 1;
  const clear = i === 1 ? p : i === 2 ? 1 - p : 0;
  const topY = 128 - 60 * split;
  const bottomY = 128 + 60 * split;
  const itemY = 128 - 60 * frozen;
  const q = (i === 4 || i === 6) && p > 0.45 ? 2 : 1;
  return (
    <>
      {label(76, 22, "BOUNDARY", muted, 14)}
      {label(224, 22, "LIST SLOTS", muted, 14)}
      {label(387, 22, i < 5 ? "ITEM" : "VALUES", muted, 14)}
      {tile(76, 68, 126, "basket", gold)}
      {tile(76, 188, 126, i === 2 ? "bill · view" : "bill", mint)}
      {wire(139, 68, 183, topY, gold)}
      {wire(139, 188, 183, bottomY, mint)}
      {[0, 1].map((k) => (
        <g key={k} opacity={k ? split : 1}>
          <rect
            x="184"
            y={(k ? bottomY : topY) - 23}
            width="80"
            height="46"
            rx="12"
            stroke={k ? mint : gold}
            fill={ink}
          />
          {label(
            224,
            k ? bottomY : topY,
            clear > 0.6 ? "[  ]" : "[ • ]",
            pale,
            22,
          )}
          <g opacity={1 - clear}>
            {wire(
              264,
              k ? bottomY : topY,
              329,
              k ? 128 + 60 * frozen : itemY,
              k ? mint : gold,
            )}
          </g>
        </g>
      ))}
      <g opacity={1 - clear}>
        {tile(386, itemY, 111, "qty  " + q, q === 2 ? coral : gold, true)}
      </g>
      <g opacity={frozen}>
        {tile(386, 128 + 60 * frozen, 111, "paid  1", mint, true)}
      </g>
      {label(
        229,
        242,
        [
          "Shared list · mutable item",
          "Both paths now reach an empty list",
          "Read only through bill · still live",
          "Two structures · one mutable item",
          "A shared item can rewrite the total",
          "Copy the data the receipt promises",
          "Immutable lines · stable quantity",
        ][i],
        muted,
        16,
      )}
    </>
  );
}
function Publication({ i, p }: Frame) {
  const linked = i >= 5;
  const mode =
    i >= 6 ? "volatile" : i === 5 ? "gate" : i === 4 ? "two locks" : "plain";
  const reveal = i === 5 || i === 6 ? p : 1;
  return (
    <>
      {label(92, 24, "WRITER", gold, 15)}
      {label(365, 24, "READER", mint, 15)}
      <path
        d="M92 44V204 M365 44V204"
        stroke="#516584"
        strokeWidth="2"
        strokeDasharray="5 4"
      />
      {tile(
        92,
        68,
        143,
        i === 0 || (i === 1 && p < 0.4) ? "data = 0" : "data = 42",
        gold,
        i >= 1,
      )}
      {tile(
        92,
        148,
        156,
        i < 2
          ? "ready = false"
          : i === 4 || i === 5
            ? "release gate"
            : "ready = true",
        gold,
        i > 2 || (i === 2 && p > 0.4),
      )}
      {label(230, 77, mode, linked ? mint : muted, 16)}
      {i >= 2 && (
        <>
          {linked ? (
            wire(171, 148, 282, 112, mint, reveal)
          ) : (
            <g stroke={coral} strokeDasharray="5 6" strokeWidth="2">
              <path d="M170 148L214 134 M245 124L284 112" />
              {label(230, 129, "×", coral, 24)}
            </g>
          )}
          {tile(
            365,
            112,
            160,
            i === 4 ? "take other" : i === 5 ? "take gate" : "ready? true",
            mint,
          )}
          {tile(
            365,
            196,
            154,
            i < 3 || (linked && reveal <= 0.6)
              ? "data = ?"
              : linked
                ? "data = 42"
                : "0 or 42",
            linked ? mint : coral,
            true,
          )}
        </>
      )}
      {i === 1 && <circle cx="92" cy={89 + p * 38} r="5" fill={gold} />}
      {label(
        230,
        242,
        linked
          ? "Happens-before · if the reader sees true"
          : "Teaching model · no ordering edge across threads",
        muted,
        15,
      )}
    </>
  );
}
function Atomic({ i, p }: Frame) {
  if (i >= 6) {
    const waited = i === 8;
    const reserved = waited || (i === 7 && p > 0.5) ? 1 : 0;
    const stock = i === 6 && p < 0.3 ? 2 : 1;
    return (
      <>
        <rect
          x="37"
          y="28"
          width="386"
          height="122"
          fill="#1b2e47"
          rx="18"
          stroke={i === 6 ? coral : mint}
          strokeDasharray={i === 6 ? "5 7" : undefined}
        />
        {label(
          230,
          52,
          i === 6 ? "TWO ATOMIC CALLS" : "ONE MONITOR",
          i === 6 ? coral : mint,
          15,
        )}
        {tile(132, 100, 146, "stock   " + stock, gold, true)}
        {tile(327, 100, 158, "reserved   " + reserved, mint, true)}
        {label(228, 100, "+")}
        <path
          stroke={i === 7 ? gold : muted}
          d="M230 150V178"
          strokeWidth="3"
        />
        {tile(
          230,
          196,
          282,
          i === 7
            ? "Auditor waits outside"
            : "Auditor sees   " + (stock + reserved) + " of 2",
          i === 6 ? coral : mint,
        )}
        {label(230, 243, "Invariant · stock + reserved = 2", muted, 16)}
      </>
    );
  }
  const atomic = i === 5;
  const count = atomic
    ? p < 0.3
      ? 0
      : p < 0.75
        ? 1
        : 2
    : i < 3 || (i === 3 && p < 0.55)
      ? 0
      : 1;
  return (
    <>
      {label(230, 26, atomic ? "ATOMIC INTEGER" : "SHARED COUNTER", muted, 15)}
      <circle
        cx="230"
        cy="130"
        r="53"
        stroke={i === 4 ? coral : mint}
        strokeWidth="3"
        fill="#213550"
      />
      {label(230, 130, String(count), pale, 44)}
      {[0, 1].map((r) => {
        const x = r ? 390 : 70,
          color = r ? mint : gold;
        const write = i === 3 + r;
        const travel = atomic
          ? ease(p * 2 - r)
          : write
            ? p
            : i === r
              ? 1 - p
              : i < r
                ? 1
                : 0;
        return (
          <g key={r}>
            {label(x, 66, r ? "Worker B" : "Worker A", color)}
            <path
              stroke={color}
              d={"M" + x + " 130H" + (r ? 284 : 176)}
              strokeWidth="2"
            />
            {(atomic || write || i === r) && (
              <circle
                cx={x + (r ? -105 : 105) * travel}
                cy="130"
                r="6"
                fill={color}
              />
            )}
            {tile(
              x,
              130,
              112,
              atomic
                ? "add 1"
                : i < r
                  ? "wait"
                  : i < 2
                    ? "read 0"
                    : i >= 3 + r
                      ? "write 1"
                      : "0 + 1",
              color,
              true,
            )}
            {label(
              x,
              189,
              atomic
                ? count > r
                  ? "done"
                  : "pending"
                : i > 3 + r
                  ? "done"
                  : write
                    ? "store"
                    : i >= r
                      ? "local"
                      : "",
              muted,
              15,
            )}
          </g>
        );
      })}
      {label(
        230,
        239,
        atomic
          ? "One indivisible update per sale"
          : i === 4
            ? "Two writes · same result"
            : "Possible schedule · both reads before writes",
        i === 4 ? coral : muted,
        16,
      )}
    </>
  );
}
const plate = {
  "java.alias@1": Alias,
  "java.snapshot@1": Snapshot,
  "java.publish@1": Publication,
  "java.reserve@1": Atomic,
};
export function Plate({
  edition,
  i,
  progress,
  still,
}: {
  edition: PilotRef;
  i: number;
  progress: number;
  still: boolean;
}) {
  const Diagram = plate[edition];
  const cue = stories[edition].scenes[i];
  return (
    <div className="pilot-frame">
      <svg
        className="story-diagram"
        viewBox="0 0 460 264"
        role="img"
        aria-label={cue.title + ". " + cue.en}
      >
        <Diagram i={i} p={still ? 1 : ease(progress * 1.75)} />
      </svg>
      <div className="pilot-code">
        <small>
          JAVA 21 ·{" "}
          {edition === "java.snapshot@1" && i === 3
            ? "CONSTRUCTOR CHANGE"
            : "EXCERPT"}
        </small>
        {cue.lines.map((line, k) => (
          <code key={k} aria-current={k === cue.active ? "step" : undefined}>
            <span aria-hidden="true">{k + 1}</span>
            {line}
          </code>
        ))}
      </div>
    </div>
  );
}
