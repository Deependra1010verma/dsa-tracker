import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { spokenText, type Language } from "./speech";
import "./narration.css";

type Status = "idle" | "loading" | "playing" | "paused" | "finished" | "failed";
type Controller = {
  active: SpeechSynthesisUtterance | null;
  timer?: ReturnType<typeof setTimeout>;
};
const preferenceKey = "careeros.narration.language";

function preferredLanguage() {
  try {
    return localStorage.getItem(preferenceKey) === "hinglish"
      ? "hinglish"
      : "en";
  } catch {
    return "en";
  }
}
function matches(voice: SpeechSynthesisVoice, language: Language) {
  const code = voice.lang.toLowerCase().replace("_", "-");
  return (
    voice.localService === true &&
    (language === "hinglish" ? code === "en-in" : /^en(?:-|$)/.test(code))
  );
}
export default function SceneNarration({
  lines,
  scope,
  stopVisual,
  interrupted,
}: {
  lines: readonly (readonly [string, string])[];
  scope: string;
  stopVisual: () => void;
  interrupted: number;
}) {
  const engine =
    typeof SpeechSynthesisUtterance !== "undefined"
      ? window.speechSynthesis
      : undefined;
  const [language, setLanguage] = useState<Language>(preferredLanguage);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [chosen, setChosen] = useState("");
  const [rate, setRate] = useState(1);
  const [captions, setCaptions] = useState(true);
  const [status, setStatus] = useState<Status>("idle");
  const [segment, setSegment] = useState<number>();
  const controller = useRef<Controller>({ active: null });
  const options = voices.filter((voice) => matches(voice, language));
  const voice =
    options.find((item) => item.voiceURI === chosen) ??
    options.find((item) => item.default) ??
    options[0];
  const script = lines.map((row) => row[language === "en" ? 0 : 1]);

  function cancel() {
    const old = controller.current;
    controller.current = { active: null };
    clearTimeout(old.timer);
    if (old.active) {
      engine?.cancel();
      if (engine?.paused) engine.resume();
    }
  }
  function stop() {
    cancel();
    setStatus("idle");
    setSegment(undefined);
  }

  useEffect(() => {
    if (!engine) return;
    const update = () => setVoices(engine.getVoices());
    update();
    engine.addEventListener("voiceschanged", update);
    return () => engine.removeEventListener("voiceschanged", update);
  }, [engine]);
  useLayoutEffect(() => {
    stop();
    return cancel;
  }, [scope, interrupted]);
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [engine]);

  function play() {
    if (!engine || !voice) return;
    stopVisual();
    stop();
    if (engine.paused) engine.resume();
    function speak(index: number) {
      const utterance = new SpeechSynthesisUtterance(spokenText(script[index]));
      utterance.voice = voice!;
      utterance.lang = voice!.lang;
      utterance.rate = rate;
      const state = controller.current;
      state.active = utterance;
      setStatus("loading");
      setSegment(undefined);
      const isCurrent = () =>
        controller.current === state && state.active === utterance;
      const failed = () => {
        if (!isCurrent()) return;
        cancel();
        setSegment(undefined);
        setStatus("failed");
      };
      state.timer = setTimeout(failed, 5000);
      utterance.onstart = () => {
        if (!isCurrent()) return;
        clearTimeout(state.timer);
        setSegment(index);
        setStatus("playing");
      };
      utterance.onend = () => {
        if (!isCurrent()) return;
        clearTimeout(state.timer);
        state.active = null;
        if (index + 1 < script.length) speak(index + 1);
        else {
          setStatus("finished");
          setSegment(undefined);
        }
      };
      utterance.onerror = failed;
      try {
        engine!.speak(utterance);
      } catch {
        failed();
      }
    }
    speak(0);
  }

  const playing = status === "playing";
  const paused = status === "paused";
  return (
    <section className="scene-narration" aria-label="Scene narration">
      <div className="narration-options">
        <label>
          Language{" "}
          <select
            value={language}
            onChange={(event) => {
              stop();
              setChosen("");
              const next = event.target.value as Language;
              setLanguage(next);
              try {
                localStorage.setItem(preferenceKey, next);
              } catch {
                /* session-only preference */
              }
            }}
          >
            <option value="en">English</option>
            <option value="hinglish">Hinglish</option>
          </select>
        </label>
        {options.length > 1 && (
          <label>
            Installed voice{" "}
            <select
              value={voice?.voiceURI}
              onChange={(event) => {
                stop();
                setChosen(event.target.value);
              }}
            >
              {options.map((item) => (
                <option key={item.voiceURI} value={item.voiceURI}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Speed{" "}
          <select
            value={rate}
            onChange={(event) => {
              stop();
              setRate(Number(event.target.value));
            }}
          >
            {[0.75, 1, 1.25, 1.5].map((speed) => (
              <option key={speed} value={speed}>
                {speed}×
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="narration-actions">
        <button
          disabled={!voice || status === "loading"}
          onClick={() => {
            if (playing) {
              engine?.pause();
              setStatus("paused");
            } else if (paused) {
              engine?.resume();
              setStatus("playing");
            } else play();
          }}
        >
          {playing
            ? "Pause narration"
            : paused
              ? "Resume narration"
              : status === "finished"
                ? "Replay narration"
                : "Play narration"}
        </button>
        {(playing || paused || status === "loading") && (
          <button onClick={stop}>Stop audio</button>
        )}
        <label className="narration-captions">
          <input
            type="checkbox"
            checked={captions}
            onChange={(event) => setCaptions(event.target.checked)}
          />{" "}
          Captions
        </label>
      </div>
      {!voice && (
        <p role="status">
          {language === "hinglish"
            ? "A local English (India) voice is needed for Hinglish audio."
            : "No local English voice is available."}{" "}
          Read the transcript or continue silently.
        </p>
      )}
      {status === "loading" && (
        <p role="status">Starting the installed voice…</p>
      )}
      {status === "failed" && (
        <p role="status">
          This voice did not start or stopped unexpectedly. Retry or use the
          transcript.
        </p>
      )}
      {captions && segment !== undefined && (
        <p
          className="narration-caption"
          lang={language === "hinglish" ? "hi-Latn" : "en"}
        >
          {script[segment]}
        </p>
      )}
      <details key={scope + language}>
        <summary>Scene transcript</summary>
        <div lang={language === "hinglish" ? "hi-Latn" : "en"}>
          {script.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </details>
    </section>
  );
}
