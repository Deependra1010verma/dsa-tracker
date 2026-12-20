import { canonicalPlace, continuation, rememberChapter } from "../continuation";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { localKey, readLocal, writeLocal } from "../../utils/drafts";
import { spokenText, type Language } from "../narration/speech";
import { LicensedVideo, type VideoSource } from "./LicensedVideo";
import { FilmTransport } from "./FilmTransport";
import { filmFrame, filmTimeline, useFilmPlayback } from "./playback";
import "./film.css";

export type Chapter = {
  name: string;
  title: string;
  seconds: number;
  en: string;
  hinglish: string;
  code?: string;
};

export default function WatchFilm({
  title,
  subject,
  label,
  chapters,
  resumeKey,
  initialChapter = 0,
  onChapter,
  visual,
  ending,
  transcriptTitle = "Chapter transcript",
  embedded = false,
  hideHeading = false,
  showCode = false,
  video,
}: {
  title: string;
  subject: string;
  label?: string;
  chapters: readonly Chapter[];
  resumeKey?: string;
  initialChapter?: number;
  onChapter?: (chapter: number) => void;
  visual: (chapter: number, progress: number, reduced: boolean) => ReactNode;
  ending?: ReactNode;
  transcriptTitle?: string;
  embedded?: boolean;
  hideHeading?: boolean;
  showCode?: boolean;
  video?: VideoSource;
}) {
  const [timeline] = useState(() => filmTimeline(chapters));
  const runtime = timeline[timeline.length - 1];
  const player = useRef<HTMLElement>(null);
  const [resumeWarning, setResumeWarning] = useState(false);
  const [slot] = useState(() => {
    const concept = /^#(?:theory\/[a-z]+|learn\/topic)\/([a-z]+:[a-z0-9-]+)(?:\/|$)/.exec(location.hash)?.[1];
    const key = resumeKey ?? (concept && "watch/" + concept);
    return key && localKey("film:" + key + (location.hash.endsWith("/reference") ? ":preview" : ""));
  });
  const [start] = useState(() => {
    const saved = slot ? readLocal<number>(slot) : undefined;
    const local=typeof saved === "number" && saved >= 0 && saved <= runtime ? saved : timeline[initialChapter];
    const cursor=continuation();
    const chapter=cursor && canonicalPlace(cursor.hash)===canonicalPlace(location.hash) ? cursor.chapter :
      cursor?.returnHash===location.hash ? cursor.returnChapter : undefined;
    return chapter!==undefined && chapter<chapters.length && filmFrame(timeline,local).chapter!==chapter ? timeline[chapter] : local;
  });
  const playback = useFilmPlayback(runtime, start);
  const { playing, speed, revision, seconds } = playback;
  const bookmark = playing ? Math.floor(seconds) : seconds;
  useLayoutEffect(() => {
    if (slot) setResumeWarning(!writeLocal(slot, bookmark));
  }, [slot, bookmark]);
  const { chapter, offset, progress } = filmFrame(timeline, seconds);
  useEffect(()=>{
    const hash=location.hash;
    const timer=setTimeout(()=>{if (hash===location.hash) rememberChapter(hash,chapter);},0);
    return ()=>clearTimeout(timer);
  },[chapter]);
  const [languageKey] = useState(() => localKey("watch-language"));
  const [captionKey] = useState(() => localKey("watch-captions"));
  const [language, setLanguage] = useState<Language>(() =>
    readLocal(languageKey) === "hinglish" ? "hinglish" : "en",
  );
  const [audio, setAudio] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceError, setVoiceError] = useState("");
  const [captions, setCaptions] = useState(
    () => readLocal(captionKey) !== false,
  );
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const engine =
    typeof SpeechSynthesisUtterance !== "undefined"
      ? window.speechSynthesis
      : undefined;
  const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(
    location.hostname,
  );
  const available = voices.filter(
    (v) =>
      v.localService &&
      (language === "hinglish" ? /^en[-_]IN$/i : /^en(?:[-_]|$)/i).test(v.lang),
  );
  const [voiceId,setVoiceId]=useState(()=>readLocal<string>(localKey("watch-voice"))??"");
  const voice = available.find(v=>v.voiceURI===voiceId)??available.find((v) => v.default) ?? available[0];
  const cue = chapters[chapter];
  const finished = seconds >= runtime;
  const reportChapter = useEffectEvent(() => onChapter?.(chapter));
  useLayoutEffect(() => reportChapter(), [chapter]);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (!engine || !loopback) return;
    const refresh = () => setVoices(engine.getVoices());
    refresh();
    engine.addEventListener("voiceschanged", refresh);
    return () => engine.removeEventListener("voiceschanged", refresh);
  }, [engine, loopback]);
  // Start complete cues near their boundary. Web Speech cannot seek into an utterance.
  const atCueStart = useEffectEvent(() => offset < 0.25);
  useLayoutEffect(() => {
    if (!playing || !audio || !voice || !engine || !atCueStart()) return;
    const speech = new SpeechSynthesisUtterance(spokenText(cue[language]));
    speech.voice = voice;
    speech.lang = voice.lang;
    speech.rate = speed;
    let live = true;
    const fallback = () => {
      if (!live) return;
      setVoiceError("The voice stopped. Playback continues with subtitles.");
      setAudio(false);
      setCaptions(true);
    };
    // Leave time to read subtitles before a short or accelerated cue ends.
    const cueMs = (cue.seconds * 1000) / speed;
    const timeout = window.setTimeout(fallback, Math.min(5000, cueMs / 2));
    speech.onstart = () => window.clearTimeout(timeout);
    speech.onerror = fallback;
    try {
      engine.speak(speech);
    } catch {
      fallback();
    }
    return () => {
      window.clearTimeout(timeout);
      live = false;
      engine.cancel();
    };
  }, [playing, audio, voice, engine, cue, language, speed, revision]);
  return (
    <article
      ref={player}
      className="index-film"
      aria-label={label ?? title + " film"}
    >
      {!hideHeading && (
        <header className="film-title">
          <p className="film-kicker">{subject}</p>
          {embedded ? <h2>{title}</h2> : <h1>{title}</h1>}
        </header>
      )}
      <figure className="film-stage">
        {visual(chapter, progress, reduced)}
        <figcaption>
          <span>
            {chapter + 1} / {chapters.length}
          </span>
          <strong>{cue.title}</strong>
        </figcaption>
      </figure>
      {showCode && cue.code && (
        <pre className="film-code">
          <code>{cue.code}</code>
        </pre>
      )}
      {captions && (
        <p
          className="film-caption"
          lang={language === "hinglish" ? "hi-Latn" : "en"}
        >
          {cue[language]}
        </p>
      )}
      <FilmTransport playback={playback} player={player} />
      <div className="film-transport film-settings">
        <label>
          Chapter{" "}
          <select
            aria-label="Chapter"
            value={chapter}
            onChange={(e) =>
              playback.seek(timeline[Number(e.target.value)], true)
            }
          >
            {chapters.map((c, i) => (
              <option key={c.name} value={i}>
                {i + 1}. {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Language{" "}
          <select
            aria-label="Language"
            value={language}
            onChange={(e) => {
              const selected = e.target.value as Language;
              setLanguage(selected);
              writeLocal(languageKey, selected);
              setVoiceError("");
            }}
          >
            <option value="en">English</option>
            <option value="hinglish">Hinglish</option>
          </select>
        </label>
        {available.length>1&&<label>Local voice<select aria-label="Local narration voice" value={voice?.voiceURI} onChange={e=>{setVoiceId(e.target.value);writeLocal(localKey("watch-voice"),e.target.value);}}>{available.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}</select></label>}
        {loopback && (
          <label
            title={
              voice
                ? "Use the installed local voice"
                : "No matching local voice available"
            }
          >
            <input
              type="checkbox"
              checked={audio && !!voice}
              disabled={!voice}
              onChange={(e) => {
                setAudio(e.target.checked);
                setVoiceError("");
              }}
            />{" "}
            Narration
          </label>
        )}
        <label>
          <input
            type="checkbox"
            checked={captions}
            onChange={(e) => {
              setCaptions(e.target.checked);
              writeLocal(captionKey, e.target.checked);
            }}
          />{" "}
          Subtitles
        </label>
      </div>
      {resumeWarning && <p role="status">Playback position is available in this tab only.</p>}
      {voiceError && (
        <p className="film-help" role="status">
          {voiceError}
        </p>
      )}
      {audio && voice && (
        <p className="film-help">
          After a mid-chapter change, narration resumes at the next chapter.{" "}
          <button type="button" onClick={() => playback.playFrom(timeline[chapter])}>
            Restart chapter for narration
          </button>
        </p>
      )}
      <details className="film-script">
        <summary>{transcriptTitle}</summary>
        {cue.code && <pre>{cue.code}</pre>}
        <p>{cue[language]}</p>
        <p className="film-help">
          This walkthrough animates in your browser. <kbd>Space</kbd> or <kbd>K</kbd> to play or pause. <kbd>←</kbd> and{" "}
          <kbd>→</kbd> skip 5 seconds. Focus the timeline for its own keyboard
          controls.
        </p>
      </details>
      {finished && ending}
      {video && <LicensedVideo source={video} onOpen={()=>{if(playing)playback.toggle();}} />}
    </article>
  );
}
