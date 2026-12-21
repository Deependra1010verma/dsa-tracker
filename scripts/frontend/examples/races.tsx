import { useState } from "react";
export default function Flag({ save }: { save: (next: boolean) => Promise<void> }) {
  const [flag, set] = useState(false),
    [busy, wait] = useState(false),
    [msg, say] = useState("");
  return (
    <>
      <button
        disabled={busy}
        aria-pressed={flag}
        onClick={async () => {
          wait(true);
          set(!flag);
          say("Pending");
          try {
            await save(!flag);
            say("Confirmed");
          } catch {
            set(flag);
            say("Rejected. Try again.");
          } finally {
            wait(false);
          }
        }}
      >
        Reviewed
      </button>
      <output>{msg}</output>
    </>
  );
}
