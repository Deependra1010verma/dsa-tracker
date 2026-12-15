import type { Journal } from "./contract.js";
import { studioBytes, studioChanges } from "./studio.js";
import { usage } from "./studioDomain.js";

export const growthFeature = "career-capacity-v2";
export const expanded = (j: Journal) =>
  j.events.some((e) => e.command.action === "expand-capacity");

export function capacity(j: Journal, editionTwo = expanded(j)) {
  const factor = editionTwo ? 2 : 1;
  const { changes, bytes } = usage(j);
  const view = {
    edition: factor,
    bytes: Buffer.byteLength(JSON.stringify(j)),
    events: j.events.length,
    maxEvents: 2500 * factor,
    maxBytes: 2_000_000 * factor,
    studio: {
      changes,
      bytes,
      maxChanges: studioChanges * factor,
      maxBytes: studioBytes * factor,
    },
  };
  const near =
    Math.max(
      view.bytes / view.maxBytes,
      view.events / view.maxEvents,
      changes / view.studio.maxChanges,
      bytes / view.studio.maxBytes,
    ) >= 0.8;
  return { ...view, near };
}
function enforce(c: ReturnType<typeof capacity>) {
  if (c.events > c.maxEvents || c.bytes > c.maxBytes)
    throw Error(
      "Career history is full. Review storage in Mission control. Saved work stays readable.",
    );
  if (
    c.studio.changes > c.studio.maxChanges ||
    c.studio.bytes > c.studio.maxBytes
  )
    throw Error(
      "Project Studio history is full. Review storage in Mission control. Saved work stays readable.",
    );
}

// An explicit journal entry gives the change the same revision and retry
// semantics as every other edit. It cannot legitimize an over-limit prefix.
export function checkCapacity(j: Journal) {
  const i = j.events.findIndex((e) => e.command.action === "expand-capacity");
  if (i >= 0) {
    const before = capacity(
      { _id: j._id, events: j.events.slice(0, i) },
      false,
    );
    enforce(before);
    if (
      !before.near ||
      j.events.some((e, k) => k > i && e.command.action === "expand-capacity")
    )
      throw Error(
        "Expansion is available once, from 80% of either storage budget.",
      );
  }
  enforce(capacity(j, i >= 0));
}
