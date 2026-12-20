import { architectureFor } from "../../api/learning/architecture";
import { Estimate } from "./Experiments";
import "./board.css";

export default function InterviewEstimate({ topic }: { topic: string }) {
  return (
    <div className="arch">
      <Estimate task={architectureFor(topic)!} />
    </div>
  );
}
