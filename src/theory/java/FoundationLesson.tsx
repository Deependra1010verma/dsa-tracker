import PredictionTrace from "./PredictionTrace";
import type { FoundationStep } from "../../api/learning/javaFoundations";
import { completeFoundationSource, foundationLessons } from "./foundationLessons";

type Trace = (n: number) => string[];
function branch(mark: number) {
  const invalid = mark < 0 || mark > 100;
  return [
    `mark = ${mark}`,
    `mark < 0 || mark > 100 → ${invalid}`,
    ...(invalid ? ["Print INVALID"] : [
      `mark >= 75 → ${mark >= 75}`, "Print " + (mark >= 75 ? "DISTINCTION" : "KEEP LEARNING"),
    ]),
  ];
}
function loop(end: number) {
  const lines = ["total = 0"];
  let total = 0;
  for (let n = 1; n <= end; n++) {
    if (n === 2) lines.push("n = 2 → continue to the update");
    else {
      total += n;
      lines.push(`n = ${n} → total = ${total}`);
    }
  }
  return [...lines, `n = ${end + 1} → condition false`, "Print " + total];
}
function pattern(size: number) {
  const lines = ["Begin with row = 1"];
  for (let row = 1; row <= size; row++) {
    for (let column = 1; column <= row; column++)
      lines.push(`row = ${row}, column = ${column} → print ${"*".repeat(column)} so far on this row`);
    lines.push(`column = ${row + 1} → end row ${row}`);
  }
  return [...lines, `row = ${size + 1} → stop`];
}
function recurse(n: number) {
  const lines = Array.from({length:n}, (_, i) => {
    const current = n - i;
    return `sumTo(${current}) waits for sumTo(${current - 1})`;
  });
  let total = 0;
  lines.push("sumTo(0) returns 0");
  for (let i = 1; i <= n; i++) {
    total += i;
    lines.push(`sumTo(${i}) returns ${total}`);
  }
  return [...lines, "Print " + total];
}
const traces: Partial<Record<FoundationStep, {label:string; examples:number[]; run:Trace}>> = {
  values: {label:"Minutes", examples:[150, 59, 60], run: n => [
    `minutes = ${n}`, `hours = ${Math.trunc(n / 60)}`, `remainder = ${n % 60}`,
    `Cast minutes to double and divide. Fractional hours = ${n / 60}`,
  ]},
  branches: {label:"Mark", examples:[75, 74, 101], run:branch},
  loops: {label:"Inclusive upper bound", examples:[4, 1, 5], run:loop},
  patterns: {label:"Rows", examples:[3, 1, 4], run:pattern},
  methods: {label:"Fee", examples:[5, 0, 20], run:n => [
    `main has amount = 100 and evaluates fee = ${n}`,
    `addFee starts with its own amount = 100 and fee = ${n}`, `addFee returns ${100 + n}`,
    `main stores billed = ${100 + n}. Its amount is still 100.`,
  ]},
  recursion: {label:"Starting n", examples:[3, 0, 4], run:recurse},
  arrays: {label:"Middle array element", examples:[7, 0, -1], run:n => [
    `counts = [4, ${n}, 2], total = 0`, "i = 0 → total = 4", `i = 1 → total = ${4 + n}`,
    `i = 2 → total = ${6 + n}`, "i = 3 equals length → stop",
  ]},
  aliases: {label:"Value written through copy", examples:[8, 0, 1], run:n => [
    "original reaches array A, [1]", "copy also reaches array A", `A[0] now contains ${n}`,
    "copy now reaches a separate array B, [9]", `original still reaches A. Print ${n}.`,
  ]},
  strings: {label:"Replacement character", examples:[111, 120], run:n => {
    const letter = String.fromCharCode(n);
    const changed = letter + "d" + letter;
    return ["label reaches \"ada\"", `Discard result "${changed}". label still reaches "ada".`,
      `Store result "${changed}" in changed`, `Print ada, ${changed}, then true for content equality.`];
  }},
};

function DryRun({id}: {id: FoundationStep}) {
  const trace = traces[id];
  return trace && <PredictionTrace label={trace.label}
    inputs={trace.examples.map(n=>id==="strings"?String.fromCharCode(n):String(n))}
    run={option=>trace.run(trace.examples[option])}/>;
}

export default function FoundationLesson({id,title}: {id:FoundationStep;title:string}) {
  const lesson = foundationLessons[id];
  return <article className="foundation-lesson" aria-label={title}>
    <p className="course-lede">{lesson.outcome}</p>
    <p>{lesson.prior}</p>
    <p lang="hi-Latn">{lesson.why}</p>
    <h2>Worked example</h2>
    <pre className="film-code"><code>{lesson.example}</code></pre>
    {id!=="program" && <details className="foundation-disclosure"><summary>Show the complete Main.java file</summary>
      <pre className="film-code"><code>{completeFoundationSource(id)}</code></pre>
    </details>}
    <ol>{lesson.explain.map(line=><li key={line}>{line}</li>)}</ol>
    <details className="foundation-disclosure"><summary>Expected output</summary><pre>{lesson.output}</pre></details>
    <DryRun key={id} id={id}/>
    <details className="foundation-disclosure"><summary>Debug it and explain it</summary>
      <p>{lesson.mistake}</p><p><strong>Interview answer</strong> {lesson.interview}</p><p>{lesson.apply}</p>
    </details>
  </article>;
}
