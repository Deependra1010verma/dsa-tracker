import { activityLink } from "./activity.js";
import { Schema, model } from "mongoose";
import { checksum } from "../checksum.js";
import { validPreferenceVersion as uuid } from "../studyPreferences.js";
import {
  object,
  validSettings,
  type Card,
  type Change,
  type Entry,
  type Session,
} from "./contract.js";

const schema = new Schema<Session>(
  {
    _id: String,
    edition: { type: Number },
    revision: Number,
    startedAt: String,
    updatedAt: String,
    active: Boolean,
    phase: String,
    settings: Schema.Types.Mixed,
    items: [Schema.Types.Mixed],
    dismissed: [String],
    receipts: [Schema.Types.Mixed],
  },
  { versionKey: false },
);
schema.index(
  { active: 1 },
  { unique: true, partialFilterExpression: { active: true } },
);
schema.index({ updatedAt: -1 });
export const TutorSession = model<Session>("TutorSession", schema);
export const memoryTutor = new Map<string, Session>();
const keys = (v: Record<string, unknown>, allowed: string[]) =>
  Object.keys(v).every((k) => allowed.includes(k));
const key = (v: unknown): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= 350;
const iso = (v: unknown): v is string =>
  typeof v === "string" &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString() === v;
const entry = (card: Card, at: string): Entry => ({
  assignedAt: at,
  signal: activityLink(card),
  key: card.key,
  title: card.title.slice(0, 650),
  minutes: card.minutes,
  state: "pending",
});
export class TutorError extends Error {
  constructor(
    message: string,
    readonly status = 409,
  ) {
    super(message);
  }
}
export function validCommand(v: unknown): v is Change {
  if (
    !object(v) ||
    !uuid(v.session) ||
    !uuid(v.operation) ||
    typeof v.expected !== "number" ||
    !Number.isSafeInteger(v.expected) ||
    v.expected < 0
  )
    return false;
  const base = ["session", "operation", "expected", "action"];
  switch (v.action) {
    case "adjust":
      return (
        keys(v, [...base, "settings", "keys"]) &&
        v.expected > 0 &&
        validSettings(v.settings) &&
        Array.isArray(v.keys) &&
        v.keys.length > 0 &&
        v.keys.length <= 6 &&
        v.keys.every(key) &&
        new Set(v.keys).size === v.keys.length
      );
    case "start":
      return (
        keys(v, [...base, "settings", "keys", "planRevision"]) &&
        (v.planRevision === undefined ||
          (Number.isSafeInteger(v.planRevision) &&
            Number(v.planRevision) >= 0)) &&
        v.expected === 0 &&
        validSettings(v.settings) &&
        Array.isArray(v.keys) &&
        v.keys.length > 0 &&
        v.keys.length <= 6 &&
        v.keys.every(key) &&
        new Set(v.keys).size === v.keys.length
      );
    case "replace":
      return (
        keys(v, [...base, "key", "replacement"]) &&
        key(v.key) &&
        key(v.replacement)
      );
    case "skip":
    case "done":
    case "up":
      return keys(v, [...base, "key"]) && key(v.key);
    case "pause":
    case "resume":
    case "end":
      return keys(v, base);
    default:
      return false;
  }
}
export function validSession(v: unknown): v is Session {
  if (
    !object(v) ||
    !keys(v, [
      "_id",
      "edition",
      "revision",
      "startedAt",
      "updatedAt",
      "active",
      "phase",
      "settings",
      "items",
      "dismissed",
      "receipts",
    ]) ||
    !uuid(v._id) ||
    v.edition !== 1 ||
    !validSettings(v.settings) ||
    !iso(v.startedAt) ||
    !iso(v.updatedAt) ||
    v.updatedAt < v.startedAt ||
    !["running", "paused", "ended"].includes(String(v.phase)) ||
    v.active !== (v.phase !== "ended") ||
    !Array.isArray(v.items) ||
    !v.items.length ||
    v.items.length > 6 ||
    !Array.isArray(v.receipts) ||
    !v.receipts.length ||
    v.receipts.length > 256 ||
    v.revision !== v.receipts.length ||
    !Array.isArray(v.dismissed) ||
    v.dismissed.length > 255 ||
    !v.dismissed.every(key)
  )
    return false;
  const items = v.items;
  return (
    items.every(
      (i) =>
        object(i) &&
        keys(i, [
          "key",
          "signal",
          "assignedAt",
          "title",
          "minutes",
          "state",
          "at",
        ]) &&
        key(i.key) &&
        typeof i.signal === "string" &&
        i.signal.length <= 350 &&
        iso(i.assignedAt) &&
        i.assignedAt >= String(v.startedAt) &&
        i.assignedAt <= String(v.updatedAt) &&
        typeof i.title === "string" &&
        i.title.length <= 650 &&
        Number.isInteger(i.minutes) &&
        Number(i.minutes) > 0 &&
        ["pending", "done", "skipped"].includes(String(i.state)) &&
        (i.state === "pending"
          ? i.at === undefined
          : iso(i.at) && i.at >= i.assignedAt && i.at <= String(v.updatedAt)),
    ) &&
    new Set(items.map((i) => i.key)).size === items.length &&
    items.reduce((n, i) => n + i.minutes, 0) <= v.settings.minutes &&
    v.receipts.every(
      (r) =>
        object(r) &&
        keys(r, ["id", "hash"]) &&
        uuid(r.id) &&
        typeof r.hash === "string" &&
        /^[0-9a-f]{64}$/.test(r.hash),
    ) &&
    new Set(v.receipts.map((r) => r.id)).size === v.receipts.length
  );
}
export function changeSession(
  old: Session | null,
  cmd: Change,
  cards: readonly Card[],
  now: Date,
): Session {
  const hash = checksum(cmd);
  const receipt = old?.receipts.find((r) => r.id === cmd.operation);
  if (receipt) {
    if (receipt.hash !== hash)
      throw new TutorError("Operation already used for another change.");
    return old!;
  }
  if ((old?.revision ?? 0) !== cmd.expected)
    throw new TutorError(
      "This plan changed on another device. Load its confirmed state.",
    );
  const at = new Date(
    Math.max(+now, old ? Date.parse(old.updatedAt) : 0),
  ).toISOString();
  const find = (id: string) => {
    const card = cards.find((c) => c.key === id);
    if (!card)
      throw new TutorError(
        "This activity is no longer recommended. Refresh the suggestions.",
      );
    return card;
  };
  let next: Session;
  if (cmd.action === "start") {
    if (old) throw new TutorError("Session already exists.");
    const selected = cmd.keys!.map(find);
    if (new Set(selected.map((c) => c.target)).size !== selected.length)
      throw new TutorError("Choose distinct activities.");
    next = {
      _id: cmd.session,
      edition: 1,
      revision: 0,
      startedAt: at,
      updatedAt: at,
      active: true,
      phase: "running",
      settings: cmd.settings!,
      items: selected.map((c) => entry(c, at)),
      receipts: [],
      dismissed: [],
    };
  } else {
    if (!old?.active) throw new TutorError("This session has ended.");
    next = structuredClone(old);
    if (cmd.action === "adjust") {
      if (next.phase !== "running" || !cmd.settings || !cmd.keys?.length)
        throw new TutorError("Resume before adjusting.");
      const { context, goal, mode, subject } = next.settings;
      if (
        context !== cmd.settings.context ||
        goal !== cmd.settings.goal ||
        mode !== cmd.settings.mode ||
        subject !== cmd.settings.subject
      )
        throw new TutorError("Only session duration may change.");
      const fixed = next.items.filter((i) => i.state !== "pending");
      const selected = cmd.keys.map(find);
      const targets = selected.map((c) => c.target);
      if (
        new Set(targets).size !== targets.length ||
        selected.some(
          (c) =>
            next.dismissed.includes(c.key) ||
            fixed.some(
              (i) =>
                i.key === c.key ||
                cards.find((k) => k.key === i.key)?.target === c.target,
            ),
        )
      )
        throw new TutorError("Choose distinct remaining activities.");
      next.settings = cmd.settings;
      next.items = [
        ...fixed,
        ...selected.map((c) => {
          const prior = next.items.find((i) => i.key === c.key);
          return prior ? { ...prior, minutes: c.minutes } : entry(c, at);
        }),
      ];
    } else if (cmd.action === "end") {
      next.active = false;
      next.phase = "ended";
    } else if (cmd.action === "resume" && next.phase === "paused")
      next.phase = "running";
    else if (cmd.action === "pause" && next.phase === "running")
      next.phase = "paused";
    else {
      if (next.phase !== "running")
        throw new TutorError("Resume this session to edit its plan.");
      const index = next.items.findIndex(
        (i) => i.key === cmd.key && i.state === "pending",
      );
      if (index < 0) throw new TutorError("Select a pending activity.");
      const item = next.items[index];
      if (cmd.action === "up") {
        const previous = next.items
          .slice(0, index)
          .map((i) => i.state)
          .lastIndexOf("pending");
        if (previous < 0) throw new TutorError("This activity is first.");
        [next.items[previous], next.items[index]] = [
          item,
          next.items[previous],
        ];
      } else if (cmd.action === "replace") {
        const replacement = find(cmd.replacement!);
        if (
          next.items.some(
            (i) =>
              i.key === replacement.key ||
              (cards.find((c) => c.key === i.key)?.target ===
                replacement.target &&
                i.key !== item.key),
          ) ||
          next.dismissed.includes(replacement.key)
        )
          throw new TutorError("Choose a different activity.");
        next.dismissed.push(item.key);
        next.items[index] = entry(replacement, at);
      } else if (cmd.action === "skip" || cmd.action === "done") {
        item.state = cmd.action === "skip" ? "skipped" : "done";
        item.at = at;
      } else throw new TutorError("Unsupported transition.");
    }
  }
  if (next.revision >= 255 && cmd.action !== "end")
    throw new TutorError(
      "This session reached its edit limit. End it to start another.",
    );
  next.receipts.push({ id: cmd.operation, hash });
  next.revision++;
  next.updatedAt = at;
  if (!validSession(next))
    throw new TutorError(
      "The plan exceeds the available time or session limits.",
    );
  return next;
}
