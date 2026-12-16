import { useEffect, useRef, useState } from "react";
import { localKey, readLocal, writeLocal } from "../../utils/drafts";

export const speeds = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
export type PlaybackSpeed = (typeof speeds)[number];

export function filmTimeline(chapters: readonly { seconds: number }[]) {
  return chapters.reduce(
    (boundaries, { seconds }) => {
      boundaries.push(boundaries[boundaries.length - 1] + seconds);
      return boundaries;
    },
    [0],
  );
}

export function filmFrame(boundaries: readonly number[], seconds: number) {
  const next = boundaries.findIndex((boundary) => boundary > seconds);
  const chapter = next < 0 ? boundaries.length - 2 : Math.max(0, next - 1);
  const offset = seconds - boundaries[chapter];
  return {
    chapter,
    offset,
    progress: offset / (boundaries[chapter + 1] - boundaries[chapter]),
  };
}

type Anchor = {
  seconds: number;
  at: number;
  speed: PlaybackSpeed;
  playing: boolean;
  revision: number;
};

export function useFilmPlayback(total: number, initial: number) {
  const [key] = useState(() => localKey("watch-speed"));
  const [view, setView] = useState<Anchor>(() => {
    const saved = readLocal<PlaybackSpeed>(key);
    return {
      seconds: initial,
      at: 0,
      speed: saved !== undefined && speeds.includes(saved) ? saved : 1,
      playing: false,
      revision: 0,
    };
  });
  const clock = useRef(view);
  const [preferenceError, setPreferenceError] = useState(false);
  function sample(at: number) {
    const anchor = clock.current;
    return anchor.playing
      ? Math.min(
          total,
          anchor.seconds + ((at - anchor.at) / 1000) * anchor.speed,
        )
      : anchor.seconds;
  }
  function update(
    change: Partial<Pick<Anchor, "seconds" | "playing" | "speed">>,
    transform?: (seconds: number) => number,
  ) {
    const at = performance.now();
    const anchor = clock.current;
    const position = sample(at);
    const seconds = Math.max(
      0,
      Math.min(total, transform?.(position) ?? change.seconds ?? position),
    );
    clock.current = {
      ...anchor,
      ...change,
      seconds,
      at,
      playing: (change.playing ?? anchor.playing) && seconds < total,
      revision: anchor.revision + 1,
    };
    setView(clock.current);
  }
  useEffect(() => {
    if (!view.playing) return;
    let frame: number;
    function paint() {
      frame = requestAnimationFrame(paint);
      const anchor = clock.current;
      if (!anchor.playing) return;
      const seconds = sample(performance.now());
      if (seconds >= total) {
        clock.current = { ...anchor, seconds, playing: false };
        setView(clock.current);
      } else {
        setView({ ...anchor, seconds });
      }
    }
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, [view.playing, total]);
  useEffect(() => {
    function hide() {
      if (document.hidden && clock.current.playing) update({ playing: false });
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [total]);

  return {
    ...view,
    total,
    preferenceError,
    toggle() {
      if (clock.current.playing) update({ playing: false });
      else
        update({
          playing: true,
          ...(clock.current.seconds >= total ? { seconds: 0 } : {}),
        });
    },
    playFrom(seconds: number) {
      update({ seconds, playing: true });
    },
    seek(seconds: number, pause = false) {
      update(pause ? { seconds, playing: false } : { seconds });
    },
    skip(seconds: number) {
      update({}, (position) => position + seconds);
    },
    setSpeed(speed: PlaybackSpeed) {
      if (!speeds.includes(speed) || speed === clock.current.speed) return;
      update({ speed });
      setPreferenceError(!writeLocal(key, speed));
    },
  };
}
