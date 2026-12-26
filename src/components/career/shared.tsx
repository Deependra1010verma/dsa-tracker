import { useState } from "react";
import { draftSlot, readLocal, writeLocal } from "../../utils/drafts";
import type { Block, Round, ScheduleChange, State, Values } from "../../api/career/contract";
import type { Card, Session } from "../../api/tutor/contract";
export type View = Omit<State, "rounds"|"mocks"> & {
  field:ReturnType<typeof import("../../api/career/engagement").fieldView>;
  assessmentOptions:ReturnType<typeof import("../../api/career/assessment").availableSections>;
  mocks:ReturnType<typeof import("../../api/career/assessment").mockHistory>;
  concepts:ReturnType<typeof import("../../api/career/insights").careerSkills>;
  centerHistory:ReturnType<typeof import("../../api/career/center").historyOf>;
  pagedHistory:Record<string,string>;
  studioUsage:ReturnType<typeof import("../../api/career/capacity").capacity>["studio"];
  scheduleHistory: Record<string, ScheduleChange[]>;
  native: {
    id: string;
    content: string;
    at: string;
    finished?: string;
    correct?: number;
    incorrect?: number;
  }[];
  revision: number;
  capacity:ReturnType<typeof import("../../api/career/capacity").capacity> & {canExpand:boolean};
  today: string;
  due: number;
  revisions: { title: string; due: string }[];
  next?: Card;
  scheduledInterview?: string;
  skills: Record<
    string,
    {
      label: string;
      source: string;
      route: string;
      destination?: Card["destination"];
      round?: string;
    }[]
  >;
  study: { id: string; phase: string; items: Session["items"] }[];
  receivedAt:number; serverNow:number;
  externalCases: {key:string;area:string;mode:string}[];
  defenseCases: {key:string;area:string}[];
  rounds: (Round & {
    decision?:ReturnType<typeof import("../../api/career/defense").defenseView>;
    questions: {
      id: string;
      prompt: string;
      kind: "public-practice" | "protected-case";
      previouslyPracticed: boolean;
      hint?: string;
      reference?: string;
      prerequisites?: { id: string; route: string }[];
      route?: string;
      follow?: string;
    }[];
  })[];
};
export type Save = (
  action: string,
  data: Record<string, unknown>,
  expected?: number,
) => Promise<boolean>;
export function useDraft<T>(key: string, initial: T) {
  const slot = draftSlot("career/" + key);
  const [value, set] = useState<T>(() => readLocal<T>(slot) ?? initial);
  function update(v: T) {
    writeLocal(slot, v);
    set(v);
  }
  return [value, update, () => writeLocal(slot)] as const;
}
export function Select({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: string;
  options: readonly string[] | Record<string, string>;
  onChange: (s: string) => void;
}) {
  const entries = Array.isArray(options)
    ? options.map((k) => [k, k])
    : Object.entries(options);
  return (
    <label>
      {name}
      <select
        aria-label={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {entries.map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
}
export const defaultConfig: Values = {
  Name: "",
  Subjects: "java",
  Level: "Any",
  "Experience lens": "Working engineer",
  Minutes: "15",
  Questions: "1",
  Mode: "Question practice",
  Guidance: "Independent",
};
export type Proposal = {
  revision: number;
  blocks: Block[];
  windows: { start: number; end: number; day: string }[];
  date: string;
};
export const localTime = (s: string | number, zone: string) =>
  new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zone,
    timeZoneName: "short",
  }).format(new Date(s));
