import PredictionTrace from "./PredictionTrace";
import { advancedLessons } from "./advancedLessons";

export default function AdvancedLesson({topic}: {topic:string}) {
  const lesson = advancedLessons[topic];
  if (!lesson) return null;
  return <details className="foundation-lesson foundation-disclosure">
    <summary>{lesson.title}</summary>
    <p>{lesson.use}</p>
    <p lang="hi-Latn">{lesson.hinge}</p>
    <pre className="film-code" tabIndex={0}><code>{lesson.example}</code></pre>
    <details className="foundation-disclosure"><summary>Expected output and reasoning</summary>
      <p><strong>Expected output</strong> {lesson.output}</p>
      <p>{lesson.reason}</p>
    </details>
    {lesson.trace && <PredictionTrace label={lesson.trace.label} inputs={lesson.trace.inputs} run={lesson.trace.frames}/>}
    <details className="foundation-disclosure"><summary>Debug and defend your choice</summary>
      <p>{lesson.trap}</p>
      <p><strong>Interview answer</strong> {lesson.interview}</p>
      <p><strong>Follow-up</strong> {lesson.follow}</p>
    </details>
    {lesson.next && <p><a href={lesson.next.href}>{lesson.next.label}</a></p>}
  </details>;
}
