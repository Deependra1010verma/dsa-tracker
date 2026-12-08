import { ticketRef } from "../api/theory/contract";

// Every frame ends at a statement boundary. A write frame includes successful commit.
export const episode = {
  ref: ticketRef,
  license: "MIT",
  prerequisite: "Reading a SQL WHERE clause",
  objective:
    "Explain how a conditional update preserves single ownership of a seat.",
  sources: [
    "https://www.sqlite.org/isolation.html",
    "https://www.sqlite.org/lang_returning.html",
  ],
  chapters: ["Departure", "The race", "The repair", "Field card", "Recall"],
} as const;

export type Passenger = "A" | "B";
export type Mode = "race" | "repair";
export type Receipt = "Waiting" | "Saw open" | "Confirmed" | "Sold out";
export type Frame = {
  owner: Passenger | null;
  receipts: Record<Passenger, Receipt>;
  title: string;
  caption: string;
  hinglish: string;
  sql?: string;
};
export const readSeat = "SELECT owner FROM seats WHERE id = '14A'";
export const claim = (mode: Mode) =>
  "UPDATE seats SET owner = ?\nWHERE id = '14A'" +
  (mode === "repair" ? " AND owner IS NULL" : "") +
  "\nRETURNING id";

export function bookingTrace(mode: Mode, first: Passenger): Frame[] {
  const other = first === "A" ? "B" : "A";
  const frames: Frame[] = [
    {
      owner: null,
      receipts: { A: "Waiting", B: "Waiting" },
      title: "One seat available",
      caption:
        "Two checkout requests reach the booking service. Follow their statements in one possible order.",
      hinglish:
        "Dono requests ek hi seat ke liye aayi hain. Ek possible order dekhte hain.",
    },
  ];
  for (const actor of [first, other] as const) {
    const last = frames.at(-1)!;
    frames.push({
      owner: last.owner,
      receipts: { ...last.receipts, [actor]: "Saw open" },
      title: actor + " sees an open seat",
      caption:
        "Request " +
        actor +
        " reads the seat row. This read does not reserve it.",
      hinglish:
        "Request " +
        actor +
        " ko seat khaali dikhi. Sirf padhne se seat reserve nahi hoti.",
      sql: readSeat,
    });
  }
  for (const actor of [first, other] as const) {
    const last = frames.at(-1)!;
    const success = mode === "race" || last.owner === null;
    const overwritten = success && last.owner !== null;
    frames.push({
      owner: success ? actor : last.owner,
      receipts: {
        ...last.receipts,
        [actor]: success ? "Confirmed" : "Sold out",
      },
      title: overwritten
        ? "Two confirmations for one seat"
        : success
          ? actor + " claims seat 14A"
          : "The second claim matches zero rows",
      caption: overwritten
        ? "The unconditional update replaces the owner. Both commits returned the seat ID, so both callers received confirmation."
        : success
          ? "The update matches one row. After commit, request " +
            actor +
            " receives confirmation."
          : "The database checks the current owner inside the write. The condition fails. The service sends a sold-out response.",
      hinglish: overwritten
        ? "Doosri write ne pehla owner badal diya. Dono ko confirmation mil gaya."
        : success
          ? "Ek row mili. Commit ke baad hi confirmation bheja gaya."
          : "Write ke waqt seat khaali nahi thi. Zero rows mili, isliye doosri booking reject hui.",
      sql: claim(mode),
    });
  }
  return frames;
}

export type Position = { chapter: number; step: number; first: Passenger };
export const beginning: Position = { chapter: 0, step: 0, first: "A" };
export function restorePosition(input: unknown): Position {
  if (!input || typeof input !== "object") return beginning;
  const data = input as Partial<Position>;
  if (
    !Number.isInteger(data.chapter) ||
    data.chapter! < 0 ||
    data.chapter! >= episode.chapters.length ||
    !Number.isInteger(data.step) ||
    data.step! < 0 ||
    data.step! > 4 ||
    (data.first !== "A" && data.first !== "B")
  )
    return beginning;
  return {
    chapter: data.chapter!,
    step: [1, 2].includes(data.chapter!) ? data.step! : 0,
    first: data.first,
  };
}
