import {lessons, standardLessonByRef} from "../src/api/learning/lessons";
import {work} from "../src/api/learning/javaWork";

// Keep lesson navigation and all three deterministic variants usable offline.
// Only the server resolves explanations, recall keys and solutions after a save.
export function publicLessons() {
  const prompts = Object.fromEntries(Object.entries(lessons).map(([ref,lesson])=>{
    const exercises = Object.fromEntries(lesson.exerciseIds.map(id=>[id,
      (id===lesson.seededExercise?[0,1,2]:[0]).map(seed=>{
        const {title,mode,prompt,source,options,followUps}=lesson.exercise(id,seed)!;
        return {title,mode,prompt,source:id==="remove-bug"?undefined:source,options,followUps};
      })]));
    return [ref,{...lesson,exercises}];
  }));
  const standard = [...standardLessonByRef].map(([id,{fixtures,relatedRefs,content}])=>{
    const used = content.stages.flatMap(stage=>stage.experiment?.cases.map(c=>c.fixture)??[]);
    return [id,{fixtures:Object.fromEntries(used.map(key=>[key,{source:fixtures[key].source}])),relatedRefs}];
  });
  return `export const lessons=${JSON.stringify(prompts)};
    for(const lesson of Object.values(lessons)) lesson.exercise=(id,seed)=>lesson.exercises[id]?.[seed];
    export const exerciseFor=(ref,id,seed)=>lessons[ref]?.exercise(id,seed);
    export const standardLessonByRef=new Map(${JSON.stringify(standard)});`;
}
export function publicWork() {
  const tasks=work.map(({id,topic,ref,title,bridge,brief,hints,milestones,why,change})=>
    ({id,topic,ref,title,bridge,brief,hints,milestones,why,change}));
  return `export const work=${JSON.stringify(tasks)};
    export const workIds=w=>["implement-"+w.id,"change-"+w.id,"repair-"+w.id];
    export const workFor=(ref,id)=>work.find(w=>w.ref===ref&&workIds(w).includes(id));`;
}
