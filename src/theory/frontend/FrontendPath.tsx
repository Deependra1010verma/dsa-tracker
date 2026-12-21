import {Guide} from "./Guide";
import VisualConceptPath from "../VisualConceptPath";
import { conceptRoute } from "../curriculumRoutes";
import { frontendConcepts } from "./content";

const concepts = frontendConcepts.map((lesson) => ({
  ...lesson,
  explanation: lesson.why,
  example: lesson.diagram.result,
}));
const groups = [{ title: "Frontend Engineering", concepts }];
const titles = new Map(concepts.map((lesson) => [lesson.id, lesson.title]));

export default function FrontendPath({
  id,
  choose,
  back,
}: {
  id: string;
  choose: (id: string) => void;
  back: () => void;
}) {
  return (
    <VisualConceptPath supplementary={topic=><Guide topic={topic}/>}
      id={id}
      choose={choose}
      back={back}
      groups={groups}
      title="Frontend Engineering"
      className="design-path frontend-path"
      reference={(ref) => (
        <a href={conceptRoute(ref)}>{titles.get(ref) ?? ref}</a>
      )}
      related={() => (
        <nav aria-label="Practical frontend exercise">
          <a href="#engineering/client">Investigate the loan form</a>
        </nav>
      )}
    />
  );
}
