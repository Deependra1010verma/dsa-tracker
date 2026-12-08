import type { ComponentProps } from "react";
import SceneNarration from "./SceneNarration";
import { journeyCues, type CueId } from "./journeyCues";
export default function JourneyNarration({
  cue,
  ...props
}: Omit<ComponentProps<typeof SceneNarration>, "lines"> & { cue: CueId }) {
  return <SceneNarration {...props} lines={journeyCues[cue]} />;
}
