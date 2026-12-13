import { useEffect, useRef, useState, type RefObject } from "react";
import { speeds, type PlaybackSpeed, type useFilmPlayback } from "./playback";

function timestamp(seconds: number) {
  return (
    Math.floor(seconds / 60) +
    ":" +
    String(Math.floor(seconds % 60)).padStart(2, "0")
  );
}

export function FilmTransport({
  playback,
  player,
}: {
  playback: ReturnType<typeof useFilmPlayback>;
  player: RefObject<HTMLElement | null>;
}) {
  const [fullscreen, setFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [shortcutNotice, setShortcutNotice] = useState("");
  const fullRequest = useRef(false);

  async function toggleFullscreen() {
    const element = player.current;
    if (!element || fullRequest.current) return;
    if (expanded) {
      setExpanded(false);
      setShortcutNotice("");
      return;
    }
    fullRequest.current = true;
    try {
      if (document.fullscreenElement === element)
        await document.exitFullscreen();
      else if (document.fullscreenEnabled && element.requestFullscreen)
        await element.requestFullscreen();
      else throw new Error("Fullscreen unavailable");
    } catch {
      if (player.current !== element) return;
      if (document.fullscreenElement === element) {
        setShortcutNotice("Use your browser’s fullscreen control to exit.");
      } else {
        setExpanded(true);
        setShortcutNotice(
          "Browser fullscreen is unavailable. The player is expanded on this page.",
        );
      }
    } finally {
      fullRequest.current = false;
    }
  }

  useEffect(() => {
    const element = player.current;
    function change() {
      setFullscreen(document.fullscreenElement === element);
      setShortcutNotice("");
    }
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, [player]);

  // The listener reads the latest transport without reinstalling on every animation frame.
  const handleShortcut = useRef<(event: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    handleShortcut.current = (event) => {
      const { key, target } = event;
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      if (key === "Escape" && expanded) {
        setExpanded(false);
        setShortcutNotice("");
        return;
      }
      if (
        !(target instanceof HTMLElement) ||
        player.current?.closest("fieldset:disabled")
      )
        return;
      if (target !== document.body && !player.current?.contains(target)) return;
      if (
        target.isContentEditable ||
        target.closest("input, select, button, textarea, a, summary")
      )
        return;
      if (key === " " || key.toLowerCase() === "k") {
        if (!event.repeat) playback.toggle();
      } else if (key === "ArrowLeft" || key === "ArrowRight") {
        playback.skip(key === "ArrowLeft" ? -5 : 5);
      } else return;
      event.preventDefault();
    };
  });
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => handleShortcut.current(event);
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, []);

  const { seconds, total, playing, speed } = playback;
  const elapsed = timestamp(seconds);
  const remaining = timestamp(Math.ceil(total - seconds));

  return (
    <div className="film-playback" data-expanded={expanded || undefined}>
      <div className="film-timeline">
        <span aria-hidden="true">{elapsed}</span>
        <input
          type="range"
          aria-label="Playback position"
          aria-valuetext={elapsed + " elapsed, " + remaining + " remaining"}
          min={0}
          max={total}
          step={0.01}
          value={seconds}
          onChange={(event) => playback.seek(event.target.valueAsNumber)}
          onKeyDown={(event) => {
            if (
              !["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"].includes(
                event.key,
              )
            )
              return;
            event.preventDefault();
            playback.skip(
              event.key === "ArrowLeft" || event.key === "ArrowDown" ? -5 : 5,
            );
          }}
        />
        <span aria-hidden="true">−{remaining}</span>
      </div>
      <div className="film-transport">
        <button className="film-play" onClick={playback.toggle}>
          {playing
            ? "Pause film"
            : seconds >= total
              ? "Replay film"
              : seconds === 0
                ? "Play film"
                : "Resume film"}
        </button>
        <button onClick={() => playback.skip(-5)} aria-label="−5 s · Back 5 seconds">
          −5 s
        </button>
        <button onClick={() => playback.skip(5)} aria-label="+5 s · Forward 5 seconds">
          +5 s
        </button>
        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(event) =>
            playback.setSpeed(Number(event.target.value) as PlaybackSpeed)
          }
        >
          {speeds.map((value) => (
            <option value={value} key={value}>
              {value}×
            </option>
          ))}
        </select>
        <button onClick={() => void toggleFullscreen()}>
          {fullscreen
            ? "Exit fullscreen"
            : expanded
              ? "Restore player size"
              : "Fullscreen"}
        </button>
      </div>
      {shortcutNotice && (
        <p className="film-help" role="status">
          {shortcutNotice}
        </p>
      )}
      {playback.preferenceError && (
        <p className="film-help" role="status">
          Speed is set for this visit. Browser storage is unavailable.
        </p>
      )}
    </div>
  );
}
