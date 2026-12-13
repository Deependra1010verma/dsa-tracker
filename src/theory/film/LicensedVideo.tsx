import { useState } from "react";

// Only trusted lesson definitions supply local media URLs. The player loads on request.
export type VideoSource = {
  title: string;
  asset: string;
  captions: string;
  credit: string;
  license: string;
  licenseUrl: string;
  transcript?: string;
};

export function LicensedVideo({
  source,
  onOpen,
}: {
  source: VideoSource;
  onOpen: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="film-script" aria-label={source.title}>
      <button
        className="secondary-btn"
        aria-expanded={open}
        onClick={() => {
          if (!open) onOpen();
          setOpen(!open);
        }}
      >
        {open ? "Close supplemental video" : "Open supplemental video"}
      </button>
      {open && (
        <>
          <h3>{source.title}</h3>
          <video controls playsInline preload="metadata" src={source.asset}>
            <track
              kind="captions"
              src={source.captions}
              srcLang="en"
              label="English"
              default
            />
          </video>
          {source.transcript && (
            <details>
              <summary>Video transcript</summary>
              <p>{source.transcript}</p>
            </details>
          )}
          <p>
            {source.credit} · <a href={source.licenseUrl}>{source.license}</a>
          </p>
        </>
      )}
    </section>
  );
}
