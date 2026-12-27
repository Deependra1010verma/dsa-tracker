import test from "node:test";
import assert from "node:assert/strict";
import { journey } from "../src/api/learning/catalog";
import { hashMap } from "../src/api/learning/journey";
import { topicProgress } from "../src/api/learning/progress";
import { currentStep, outcomes, recommendation, resolveTopic, resumeTarget, sectionFor,
  standing, startTopic, statusLabel, stepLink, subjectLink } from "../src/theory/courseModel";
import { continuation, lessonPosition, remember } from "../src/theory/continuation";
import { setDraftScope } from "../src/utils/drafts";
import { workspaces, workspaceLocation } from "../src/workspaceNavigation";

const topic = journey.topics.get(hashMap)!;
const initial = topicProgress(topic,undefined,null,Date.now());
test("one Learn destination retains aliases, DSA ordering and all course step bindings", () => {
  const course = workspaces.find(w=>w.id==="theory")!;
  assert.equal(course.label,"Learn");
  assert.equal(course.destinations[0].href,"#learn");
  assert.equal(workspaces.find(w=>w.id==="dsa")?.destinations[0].href,"#dsa/problems");
  for(const {href} of course.destinations) assert.equal(workspaceLocation("theory",href,false).workspace,"theory");
  for(const s of journey.subjects) {
    assert.ok(outcomes[s.id]);
    assert.equal(workspaceLocation("theory",subjectLink(s.id),false).page,"#learn");
    for (const m of s.modules) for (const t of m.topics) {
      assert.equal(resolveTopic(startTopic(t.id)),t);
      assert.equal(resolveTopic(t.route),t);
      for(const step of t.steps) {
        const url=stepLink(t,step);
        if (!url.startsWith("#learn/topic/")) continue;
        assert.equal(currentStep(t,url)?.id,step.id);
        assert.equal(currentStep(t,stepLink(t,step,true))?.id,step.id);
        if (step.exercise) {
          assert.equal(lessonPosition(url)?.activity,step.exercise);
          assert.equal(sectionFor(step),"Practice");
        }
      }
    }
  }
});
test("legacy visual and written positions reopen through Learn without rewriting history",()=>{
  setDraftScope("course-test");
  const written="#learn/lesson/java-equality@1/Practice/collision-invoices/2";
  remember(written,"Equality");
  assert.equal(resumeTarget()?.hash,"#learn/topic/java:equality/Practice/collision-invoices/2");
  remember(startTopic("java:collections")+"/reference","Reference");
  remember("#learn/topic/java:equality/Notes","Notes");
  assert.equal(continuation()?.hash,written);
  remember(topic.route+"/transfer/delayed","Java");
  assert.equal(resumeTarget()?.hash,"#learn/topic/java:equality/transfer/delayed");
  remember(topic.route,"Visual");
  assert.equal(resumeTarget()?.hash,"#learn/topic/java:equality/watch");
  remember("#learn/lesson/java-generics@1/Learn/1","Generics");
  assert.equal(resumeTarget()?.hash,"#learn/lesson/java-generics@1/Learn/1");
});
test("course recommendations distinguish assisted work, review due, completion and retention",()=>{
  assert.equal(statusLabel(initial,true),"Opened");
  assert.equal(recommendation(topic,initial).href,startTopic(hashMap));
  const assisted={...initial,practiced:true,initial:"assisted" as const,remaining:["check"]};
  assert.match(statusLabel(assisted),/help/);
  assert.match(recommendation(topic,assisted).label,/Review/);
  const completed={...initial,practiced:true,independentlyAssessed:true,complete:true,remaining:[]};
  assert.equal(statusLabel(completed),"Independently assessed");
  assert.equal(recommendation(topic,completed).href,startTopic("java:comparators"));
  assert.match(recommendation(topic,{...completed,reviewStep:"delayed",revisionDue:true}).href,/transfer\/delayed$/);
  assert.equal(statusLabel({...completed,masteryEvidence:true}),"Delayed concept match");
  const subject=journey.subjects[0];
  const rows=Object.fromEntries(subject.modules.flatMap(m=>m.topics.map(t=>[t.id,completed])));
  assert.ok(standing(subject,rows).complete);
  assert.equal(standing(subject,{...rows,[topic.id]:assisted}).next,topic.id);
});
