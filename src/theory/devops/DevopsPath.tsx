import { lazy, Suspense } from "react";
import { conceptRoute } from "../curriculumRoutes";
import VisualConceptPath from "../VisualConceptPath";
import { devopsConcepts, devopsGroups, type DevopsLab } from "./content";
import "../design/design.css";
import "./devops.css";

const Guide=lazy(()=>import("./Guide"));
const Film = lazy(() => import("./Film"));
const Labs = lazy(() => import("./Labs"));

const connections: Record<string, readonly [string, string]> = {
  "devops:git": ["spring:testing","Spring test boundaries"],
  "devops:ci": ["spring:integration-tests","Spring integration fixtures"],
  "devops:deployment": ["spring:deployment","Spring graceful shutdown"],
  "devops:containers": ["os:containers","Operating-system container isolation"],
  "devops:networking": ["net:ip","IP addressing and routes"],
  "devops:config": ["spring:configuration","External Spring configuration"],
  "devops:probes": ["spring:actuator","Spring operational endpoints"],
  "devops:release": ["hld:reliability","User-facing reliability and SLOs"],
  "devops:incident": ["hld:observability","Distributed observability"],
  "devops:backup": ["hld:disaster-recovery","RTO, RPO and restore design"],
};
const names = Object.fromEntries(Object.values(connections).map(([id,label]) => [id,label]));
function Link({ id, label }: {id: string; label?: string}) {
  return <a href={conceptRoute(id)}>
    {label ?? devopsConcepts.find((concept) => concept.id === id)?.title ?? names[id] ?? id}
  </a>;
}
export default function DevopsPath({ id, choose, back }: {id: string; choose: (id: string) => void; back: () => void}) {
  return <VisualConceptPath<DevopsLab> title="DevOps and Cloud" className="devops-path" groups={devopsGroups}
    id={id} choose={choose} back={back} assessment="devops" reference={(ref) => <Link id={ref} />}
    supplementary={key=><Suspense fallback={null}><Guide topic={key}/></Suspense>}
    related={(key) => {
      const connection = key && connections[key];
      if (connection) return <nav className="design-assess" aria-label="Related lesson"><Link id={connection[0]} label={connection[1]} /></nav>;
      return key && key !== id ? <nav className="design-assess" aria-label="Related lesson"><Link id={key} /></nav> : null;
    }}
    film={(lab, title, onExplore) => <Suspense fallback={<p role="status">Opening walkthrough…</p>}>
      <Film lab={lab} title={title} onExplore={onExplore} />
    </Suspense>}
    experiment={(lab) => <Suspense fallback={<p role="status">Opening experiment…</p>}>
      <Labs lab={lab} />
    </Suspense>}
  />;
}
