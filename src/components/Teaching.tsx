import { coaching } from "../theory/coaching";
export default function Teaching({ id }: { id: string }) {
  const l = coaching(id);
  if (!l) return null;
  return (
    <div className="teaching">
      <details>
        <summary>Simple explanation · Hinglish</summary>
        <p lang="hi-Latn">{l.hi}</p>
      </details>
      <details>
        <summary>Technical explanation and example</summary>
        <p>{l.english}</p>
        <p>{l.example}</p>
        <ol>
          {l.beats?.map((beat, i) => (
            <li key={i}>
              <strong>{beat.name}</strong>
              <p>{beat.en}</p>
              <code>{beat.code}</code>
            </li>
          )) ?? l.diagram.labels.map((x, i) => <li key={i}>{x}</li>)}
        </ol>
        <p>{l.diagram.result}</p>
        {l.sources.map(([name, url]) => (
          <p key={url}>
            <a href={url} target="_blank" rel="noreferrer">
              {name}
            </a>
          </p>
        ))}
      </details>
      <details>
        <summary>Misconceptions and trade-offs</summary>
        <p>{l.mistake}</p>
        <p>{l.tradeoff}</p>
      </details>
      <details>
        <summary>Interview and deeper practice</summary>
        <p>{l.prompt}</p>
        {l.followUp && (
          <details>
            <summary>Try a changed constraint</summary>
            <p>{l.followUp}</p>
          </details>
        )}
        {l.options.map((x) => (
          <p key={x.href}>
            <a href={x.href}>{x.label}</a>
          </p>
        ))}
      </details>
    </div>
  );
}
