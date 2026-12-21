import {sqlSteps,writtenCases} from "../api/learning/sql";
export const writtenRoutes = [...new Set(writtenCases.map(row=>row.topic))].flatMap(topic=>
 sqlSteps(topic).filter(step=>step.mode==="write").map(step=>topic+"/"+step.step.slice(0,-6)));
