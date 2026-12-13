import { checksum } from "../checksum.js";
import { replay } from "../career/domain.js";
import type { Event, Journal } from "../career/contract.js";
import type { Change } from "./contract.js";
import { TutorError } from "./session.js";

// This event and the tutor session are one commit. A competing career write
// compares the same journal revision. Ordinary tutor starts have no claim.
export function claimBlock(journal: Journal | null | undefined, cmd: Change, at: string): Event | undefined {
  const block = journal && replay(journal).blocks.find(b => b.id === cmd.session);
  if (!block && cmd.planRevision === undefined) return;
  if (!journal || !block || block.state !== "planned" || block.startedAt ||
      cmd.planRevision !== journal.events.length || checksum(cmd.keys) !== checksum(block.keys) ||
      checksum(cmd.settings) !== checksum(block.settings)) {
    throw new TutorError("This study block changed or was skipped. Refresh the schedule.");
  }
  const event: Event = {
    at: at < journal.events.at(-1)!.at ? journal.events.at(-1)!.at : at,
    command: { action: "start-block", id: cmd.operation, expected: journal.events.length, data: { key: block.id } },
  };
  try {
    replay({ ...journal, events: [...journal.events, event] });
  } catch (error) {
    throw new TutorError(error instanceof Error ? error.message : "Cannot confirm the block.");
  }
  return event;
}
