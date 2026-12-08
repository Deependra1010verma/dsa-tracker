import { useEffect, useState } from "react";

export function useTimeline(
  step: number,
  last: number,
  setStep: (step: number) => void,
  checkpoint = -1,
  enabled = true,
) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing || !enabled || step >= last) return;
    const timer = setTimeout(() => {
      const next = step + 1;
      if (next === checkpoint || next === last) setPlaying(false);
      setStep(next);
    }, 2400);
    return () => clearTimeout(timer);
  }, [playing, enabled, step, last, checkpoint, setStep]);
  useEffect(() => {
    const pauseWhenHidden = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () =>
      document.removeEventListener("visibilitychange", pauseWhenHidden);
  }, []);
  function seek(next: number) {
    setPlaying(false);
    setStep(Math.max(0, Math.min(last, next)));
  }
  function toggle() {
    if (step === last) seek(0);
    else setPlaying(!playing);
  }
  return { playing, pause: () => setPlaying(false), seek, toggle };
}

export function Timeline({
  step,
  last,
  playing,
  seek,
  toggle,
  markers,
  hold = false,
}: {
  step: number;
  last: number;
  playing: boolean;
  seek: (step: number) => void;
  toggle: () => void;
  markers: readonly { step: number; label: string }[];
  hold?: boolean;
}) {
  const active = markers.filter((marker) => marker.step <= step).at(-1)?.step;
  return (
    <>
      <div className="transport" role="group" aria-label="Timeline controls">
        <button onClick={() => seek(step - 1)} disabled={step === 0}>
          Back
        </button>
        <button onClick={() => seek(step + 1)} disabled={step === last}>
          Step forward
        </button>
        <button onClick={toggle} disabled={hold}>
          {step === last ? "Replay" : playing ? "Pause" : "Play"}
        </button>
      </div>
      <div className="track" role="group" aria-label="Jump to a frame">
        {markers.map((marker) => (
          <button
            key={marker.step}
            onClick={() => seek(marker.step)}
            aria-current={marker.step === active ? "step" : undefined}
          >
            {marker.label}
          </button>
        ))}
      </div>
    </>
  );
}
