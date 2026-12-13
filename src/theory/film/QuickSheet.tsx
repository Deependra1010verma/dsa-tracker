import type { ReactNode } from "react";

export function QuickSheet({
  title,
  visual,
  distinctions,
  next,
}: {
  title: string;
  visual: ReactNode;
  distinctions: readonly (readonly [question: string, answer: string])[];
  next?: ReactNode;
}) {
  return (
    <article className="index-film film-sheet">
      <h2>{title}</h2>
      <p>Recall the mechanism first. Open a prompt below to compare your explanation.</p>
      {visual}
      {distinctions.map(([question, answer]) => (
        <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
      {next}
    </article>
  );
}
