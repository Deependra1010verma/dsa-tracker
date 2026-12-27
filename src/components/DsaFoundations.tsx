import { dsaFoundations } from "../learning/dsaFoundations";

export default function DsaFoundations() {
  return <details className="pattern-guide">
    <summary>Algorithm reasoning foundations</summary>
    <p>Try each example by hand before opening the reasoning. Then use the changed case to check your explanation.</p>
    {dsaFoundations.map(item=><details key={item.id}>
      <summary>{item.title}</summary>
      <p>{item.prompt}</p>
      <details>
        <summary>Compare reasoning</summary>
        <p>{item.answer}</p>
        <p>{item.transfer}</p>
      </details>
    </details>)}
  </details>;
}
