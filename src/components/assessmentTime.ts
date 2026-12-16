import { useState, useEffect } from "react";
export const timeLabel = (milliseconds: number) => {
  const seconds = Math.ceil(milliseconds / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
};

// Only an estimate for display. The saved server instants determine the result.
export function useRemaining(
  serverNow: number,
  deadline: number | undefined,
  finished: boolean,
) {
  const [remaining, setRemaining] = useState(() =>
    deadline ? Math.max(0, deadline - serverNow) : 0,
  );
  useEffect(() => {
    const duration = deadline ? deadline - serverNow : 0;
    const started = performance.now();
    const tick = () =>
      setRemaining(Math.max(0, duration - (performance.now() - started)));
    tick();
    if (!deadline || finished) return;
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [serverNow, deadline, finished]);
  return remaining;
}
