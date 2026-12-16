export const curriculumPort = 4191;

export function conceptRoute(id: string) {
  const area = id.split(":")[0];
  return "#theory/" + (area === "oop" ? "java" : area) + "/" + id;
}

export const learningPaths = [
  { name: "Frontend Engineering", description: "Deliver a loan form and diagnose its behavior from input to API confirmation.",
    lessons: ["frontend:forms","frontend:responsive","frontend:event-loop","frontend:narrowing","frontend:state","frontend:races","frontend:api-recovery","frontend:debugging"] },
  { name: "Java Backend Engineer", description: "From Java semantics to tested delivery.",
    lessons: ["java:types","oop:constructors","db:transactions","hibernate:states","spring:service","devops:ci"] },
  { name: "Computer Science Interview Foundations", description: "Objects, execution, communication and data.",
    lessons: ["oop:classes","os:threads","net:layers","db:transactions"] },
  { name: "System Design Preparation", description: "Move from request paths and data ownership to infrastructure.",
    lessons: ["net:http","db:replication","lld:requirements","hld:replication","devops:orchestration"] },
  { name: "Full Backend Engineering Journey", description: "Build, protect and operate a service.",
    lessons: ["java:reference-copy","lld:boundaries","db:transactions","spring:mvc","spring:security-boundary","hld:queues","devops:release"] },
] as const;
