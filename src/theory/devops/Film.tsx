import WatchFilm, { type Chapter } from "../film/WatchFilm";
import { StoryDiagram, type Diagram } from "../film/StoryDiagram";
import type { DevopsLab } from "./content";

type Frame = Chapter & { diagram: Diagram };
function frame(name: string, title: string, seconds: number, labels: string[], result: string,
  en: string, hinglish: string, code?: string): Frame {
  return {name,title,seconds,en,hinglish,code,diagram:{labels,
    links: labels.length === 4 ? [[0,1],[1,2],[2,3]] : [[0,1],[1,2]], active: labels.length-1,result}};
}
const films: Record<DevopsLab, Frame[]> = {
  pipeline: [
    frame("commit","Review the order change",12,["Source diff","Commit","Pull request"],"A commit fixes the version under review",
      "A teammate changes the order quantity rule. One commit identifies the source, and a review records why the rule changed.",
      "Teammate order quantity rule change karta hai. Commit exact source batata hai, aur review reason record karta hai.","git status\ngit diff"),
    frame("checks","Stop at a failing boundary",13,["Compile","Unit test","DB integration","Quality gate"],"A failed check stops promotion",
      "Compilation checks the build. Unit tests verify policy. A disposable database integration test checks whether accepted orders actually persist.",
      "Compile build check karta hai. Unit test policy check karta hai. Disposable database test confirm karta hai ki valid order store hota hai."),
    frame("promote","Promote the tested artifact",12,["Versioned JAR","Image digest","Approval","Running release"],"Promote one tested image",
      "Record the image digest before release. Delivery can wait for approval, while continuous deployment releases a passing change automatically.",
      "Release se pehle image digest record karo. Delivery approval ka wait kar sakti hai. Continuous deployment passing change automatically release karta hai."),
  ],
  container: [
    frame("layers","Build an image",12,["Pinned base","Dependency file","Sources","App artifact"],"A source change can preserve an earlier layer",
      "Copy dependency inputs before frequently edited source files when it suits the build. An unchanged earlier stage may be reused.",
      "Build mein dependency inputs pehle aur frequently edited source baad mein rakho. Unchanged earlier stage reuse ho sakti hai.",
      "# Dockerfile sketch\nFROM <pinned-runtime-digest>\nCOPY pom.xml …\nCOPY src/ …"),
    frame("run","Run a process and attach storage",13,["Read-only image","Writable layer","Named volume"],"The data path decides where writes land",
      "A running container adds a writable layer. A named volume can hold data outside the container's lifecycle. Publish a host port only where required.",
      "Running container writable layer add karta hai. Named volume data ko container lifecycle se alag rakhta hai. Host port zaroorat par publish karo.",
      'ports: ["127.0.0.1:8081:8080"]\nvolumes: ["order-data:/var/lib/orders"]'),
    frame("replace","Replace the container",12,["Old writable layer","Recreated container","Remounted volume"],"Separate writable state from durable data",
      "Removing and replacing a container drops its original writable layer. A retained named volume can be mounted into the new container.",
      "Container remove aur replace karne se purani writable layer chali jaati hai. Retained named volume naye container mein remount ho sakta hai."),
  ],
  kubernetes: [
    frame("desired","Reconcile desired replicas",12,["Deployment","ReplicaSet","Pods","Service"],"A Service routes to eligible endpoints",
      "A Deployment specifies the desired app revision and replica count. The Service reaches selected eligible Pods while those Pods change.",
      "Deployment desired app revision aur replica count batata hai. Service eligible Pods ko route karti hai jab Pods change hote hain."),
    frame("probes","Separate readiness from liveness",13,["Startup gate","Readiness check","Traffic eligibility","Liveness check"],"Probe purpose determines the effect",
      "Readiness failure can withdraw a Pod from ordinary Service traffic. Liveness failure can restart its container after the configured threshold.",
      "Readiness fail ho toh Pod ordinary Service traffic se hat sakta hai. Liveness threshold cross ho toh container restart ho sakta hai."),
    frame("replace","Watch the identity during recovery",12,["Missing Pod","New Pod identity","Ready endpoint"],"A Pod replacement is a new instance",
      "After a Pod disappears, a controller can create a replacement if resources are available. Its identity differs from a container restart inside the same Pod.",
      "Pod hatne par controller replacement bana sakta hai agar resources hain. Naya Pod ID milta hai. Container restart mein Pod wahi rehta hai."),
  ],
  release: [
    frame("exposure","Set the initial exposure",12,["Existing version","Candidate","Small cohort"],"Expose the candidate according to the strategy",
      "A canary starts with a small traffic share. Blue-green switches after checking the other environment. Rolling updates replace instances in batches.",
      "Canary kam traffic se start karta hai. Blue-green doosra environment check karke switch karta hai. Rolling batches mein instances replace karta hai."),
    frame("signals","Compare the right metrics",12,["Old cohort","New cohort","Overall rate"],"A small cohort can hide severe failures in the aggregate",
      "At five percent exposure, a broken candidate can be hard to see in the overall error rate. Compare release cohorts and check readiness, logs and traces.",
      "Paanch percent exposure mein broken candidate overall error rate mein chhup sakta hai. Version cohorts, readiness, logs aur traces compare karo."),
    frame("recovery","Check compatibility before rollback",13,["Pause release","Verify schema","Shift or repair","Verify recovery"],"A binary rollback does not revert database changes",
      "Keep old readers compatible during rollout. If the schema removed a required field, an old binary needs compatibility restored before receiving traffic.",
      "Rollout mein old readers compatible rakho. Required field remove hua toh old binary ko traffic dene se pehle compatibility restore karo."),
  ],
};
export default function DevopsFilm({lab,title,onExplore}: {lab:DevopsLab;title:string;onExplore:()=>void}) {
  const frames = films[lab];
  return <WatchFilm title={title} subject="" hideHeading showCode chapters={frames}
    visual={(index,progress,still) => <StoryDiagram diagram={frames[index].diagram} progress={still ? 1 : progress} />}
    ending={<button className="primary-btn" onClick={onExplore}>Explore the operations trace</button>} />;
}
