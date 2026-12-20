import {writtenCases,sqlSteps} from "../../api/learning/sql";
import {sqlTeaching as guides} from "../../api/learning/sqlTeaching";
export const sqlTeaching=Object.fromEntries([...new Set(writtenCases.map(c=>c.topic))].map(topic=>[
  topic,sqlSteps(topic).filter(c=>c.mode==="write").map(c=>({...guides[c.id],title:c.title,step:c.step}))
]));
