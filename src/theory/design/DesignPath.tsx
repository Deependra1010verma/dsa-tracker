import EngineeringJourney from "./EngineeringJourney";
import { ParkingDiagrams } from "./ParkingDiagrams";
import { lazy, Suspense } from "react";
import VisualConceptPath from "../VisualConceptPath";
import { designConcepts, designGroups, designTitles, type DesignArea } from "./content";
import "./design.css";

const HldGuide=lazy(()=>import("../architecture/Library").then(m=>({default:m.Guide})));
const DesignPractice=lazy(()=>import("./DesignPractice"));
const DesignFilm = lazy(() => import("./Film"));
const Experiment = lazy(() => import("./Labs"));

const related: Record<string, string> = {
  "lld:requirements": "spring:service",
  "lld:boundaries": "spring:di",
  "lld:strategy": "spring:di",
  "lld:reservation": "isolation",
  "lld:concurrency": "db:locks",
  "lld:repository": "hibernate:states",
  "lld:lld-interview": "hld:requirements",
  "hld:requirements": "lld:requirements",
  "hld:scaling": "net:load-balancing",
  "hld:invalidation": "spring:cache",
  "hld:queues": "spring:idempotency",
  "hld:partitioning": "db:index-cost",
  "hld:hld-interview": "devops",
};
const externalTitles: Record<string, string> = {
  "oop:constructors": "Constructors and invariants", "oop:object-contracts": "Object contracts",
  "oop:dependency-direction": "Dependency direction", "java:atomicity": "Java atomicity",
  "java:executors": "Executor ownership", "net:load-balancing": "Network load balancing",
  "net:http-cache": "HTTP cache semantics", "db:replication": "Database replication",
  "db:transactions": "Database transactions", "db:locks": "Database locks",
  "db:index-cost": "Database index trade-offs", "spring:service": "Spring service boundaries",
  "spring:di": "Spring constructor injection", "spring:cache": "Spring caching",
  "spring:idempotency": "Spring idempotency lab", "hibernate:states": "Hibernate entity states",
  isolation: "Compare PostgreSQL isolation",
  devops: "Continue to DevOps and Cloud",
};

function ConceptLink({ id }: { id: string }) {
  const [track] = id.split(":");
  const path = track === "oop" ? "java" : track;
  const name = designConcepts.find((item) => item.id === id)?.title ?? externalTitles[id] ?? id;
  return <a href={id === "isolation" ? "#theory/isolation/watch" : id === "devops" ? "#theory/devops" : "#theory/" + path + "/" + id}>{name}</a>;
}

export default function DesignPath({ subject, id, choose, back }: {
  subject: DesignArea; id: string; choose: (id: string) => void; back: () => void;
}) {
  return <VisualConceptPath<import("./content").DesignLab>
    title={designTitles[subject]} className="design-path" id={id} choose={choose} back={back}
    groups={designGroups.filter((group) => group.area === subject)} assessment={subject}
    reference={(ref) => <ConceptLink id={ref} />}
    supplementary={(key) => <>{(key==="lld:requirements" || key==="hld:requirements") && <EngineeringJourney/>}{subject==="hld"?<Suspense fallback={null}><HldGuide topic={key}/></Suspense>:subject==="lld" && <>{key === "lld:uml" && <ParkingDiagrams />}<Suspense fallback={null}><DesignPractice topic={key}/></Suspense></>}</>}
    related={(key) => {
      if (!key) return null;
      const link = related[key] ?? (key !== id ? key : null);
      if (!link) return null;
      return <nav className="design-assess" aria-label="Related lesson"><ConceptLink id={link} /></nav>;
    }}
    film={(lab, title, onExplore) => <Suspense fallback={<p role="status">Opening walkthrough…</p>}>
      <DesignFilm title={title} lab={lab} onExplore={onExplore} />
    </Suspense>}
    experiment={(lab) => <Suspense fallback={<p role="status">Opening experiment…</p>}>
      <Experiment lab={lab} />
    </Suspense>}
  />;
}
