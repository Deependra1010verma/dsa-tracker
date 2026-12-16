import { frontendConcepts } from "../src/theory/frontend/content.js";
import { pilotFor, studioFor } from "../src/api/theory/javaPilot.js";
import { devopsConcepts } from "../src/theory/devops/content.js";
import { conceptRoute, curriculumPort, learningPaths } from "../src/theory/curriculumRoutes.js";
import { devopsTrack } from "../src/theory/devops/manifest.js";
import { designConcepts } from "../src/theory/design/content.js";
import { designTracks } from "../src/theory/design/manifest.js";
import { springConcepts } from "../src/theory/spring/content.js";
import { springTrack } from "../src/theory/spring/manifest.js";
import { systemsConcepts } from "../src/theory/systems/content.js";
import { systemsTracks } from "../src/theory/systems/manifest.js";
import { databaseConcepts } from "../src/theory/database/content.js";
import { databaseTracks } from "../src/theory/database/manifest.js";
import { javaConcepts } from "../src/theory/java/pathContent.js";
import { javaTracks } from "../src/theory/java/manifest.js";
// One entry per learning objective. References identify minimum prerequisites and existing material.
const tracks = [
  ...javaTracks,
  databaseTracks[0],
  ...systemsTracks,
  springTrack,
  databaseTracks[1],
  ...designTracks,
  devopsTrack,
] as const;

import { coreLessonCatalog } from "../src/api/learning/coreCatalog.js";
import {
  javaCollectionsRef,
  javaEqualityRef,
  javaGenericsRef,
  javaOrderingRef,
  javaViewsRef,
  javaIterationRef,
  javaStreamsRef,
  javaCollectorsRef,
} from "../src/api/learning/identity.js";
import {
  ticketRef,
  indexRef,
  jvmRef,
  networkRef,
} from "../src/api/theory/contract.js";

const existing = {
  ...Object.fromEntries(
    Object.entries(coreLessonCatalog).map(([name, lesson]) => [
      name,
      lesson.ref,
    ]),
  ),
  collections: javaCollectionsRef,
  equality: javaEqualityRef,
  generics: javaGenericsRef,
  comparators: javaOrderingRef,
  views: javaViewsRef,
  iteration: javaIterationRef,
  streams: javaStreamsRef,
  collectors: javaCollectorsRef,
  ticket: ticketRef,
  index: indexRef,
  heap: jvmRef,
  click: networkRef,
};

const formats = {
  micro: "Visual micro-lesson",
  infographic: "Infographic",
  trace: "Narrated trace",
  flow: "Architecture diagram",
  simulation: "Interactive experiment",
  code: "Code walkthrough",
  comparison: "Visual comparison",
  story: "Engineering story",
  interview: "Interview practice",
};

export function theoryCurriculum(verified: ReadonlySet<string>) {
  const devopsPath = new Map(devopsConcepts.map((entry) => [entry.id, entry]));
  if (devopsPath.size !== devopsConcepts.length || devopsPath.size !== 20) throw new Error("Invalid DevOps visual inventory");
  const designPath = new Map(designConcepts.map((entry) => [entry.id, entry]));
  if (designPath.size !== designConcepts.length || designPath.size !== 45) throw new Error("Invalid design visual inventory");
  const springPath = new Map(springConcepts.map((entry) => [entry.id, entry]));
  if (springPath.size !== springConcepts.length || springPath.size !== 30) throw new Error("Invalid Spring visual inventory");
  const systemsPath = new Map(systemsConcepts.map((entry) => [entry.id, entry]));
  if (systemsPath.size !== systemsConcepts.length || systemsPath.size !== 40) throw new Error("Invalid systems visual inventory");
  const databasePath = new Map(databaseConcepts.map((entry) => [entry.id, entry]));
  const databaseLabs = new Set(["db:isolation", "db:joins", "hibernate:states", "hibernate:n-plus-one"]);
  if (databasePath.size !== databaseConcepts.length || databasePath.size !== 40) throw new Error("Invalid database visual inventory");
  const visualPath = new Map(javaConcepts.map((concept) => [concept.id, concept]));
  const groups = tracks.map(([area, title, target, source]) => {
    const concepts = source
      .trim()
      .split("\n")
      .map((line) => {
        const [
          slug,
          name,
          objective,
          format,
          interview,
          requires = "",
          sourceKey,
        ] = line.split("|");
        const id = area + ":" + slug;
        const prereqs = requires
          ? requires
              .split(",")
              .map((ref) => (ref.includes(":") ? ref : area + ":" + ref))
          : [];
        if (
          !/^[a-z]+:[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ||
          !name ||
          !objective ||
          !Object.hasOwn(formats, format) ||
          !["foundation", "practical", "advanced"].includes(interview)
        ) {
          throw new Error("Invalid concept " + id);
        }
        const visual = visualPath.get(id);
        const devops = devopsPath.get(id);
        if (area === "devops" &&
          (!devops || !devops.explanation || !devops.example || !devops.tradeoff || !devops.mistake ||
            !devops.interview || !devops.diagram.result || devops.diagram.labels.length !== 4 ||
            devops.diagram.labels.some((label) => !label) || !devops.sources.length ||
            devops.sources.some((source) => !source?.[1].startsWith("https://")) ||
            devops.prerequisites.join(",") !== prereqs.join(","))) {
          throw new Error("Missing DevOps visual lesson " + id);
        }
        const design = designPath.get(id);
        if ((area === "lld" || area === "hld") &&
          (!design || !design.explanation || !design.example || !design.tradeoff || !design.mistake ||
            !design.interview || !design.diagram.result || design.diagram.labels.length !== 4 ||
            design.diagram.labels.some((label) => !label) || !design.sources.length ||
            design.sources.some((source) => !source?.[1].startsWith("https://")) ||
            design.prerequisites.join(",") !== prereqs.join(","))) {
          throw new Error("Missing design visual lesson " + id);
        }
        const spring = springPath.get(id);
        if (area === "spring" &&
          (!spring || !spring.explanation || !spring.example || !spring.mistake || !spring.interview ||
            spring.diagram.labels.length > 4 || !spring.diagram.result ||
            spring.diagram.links?.some((link) => link.some((node) => !spring.diagram.labels[node])) ||
            spring.sources.some((source) => !source?.[1].startsWith("https://")))) {
          throw new Error("Missing Spring visual lesson " + id);
        }
        const systems = systemsPath.get(id);
        if ((area === "os" || area === "net") &&
          (!systems || !systems.lesson || !systems.pitfall || !systems.prompt || !systems.diagram.result ||
            systems.diagram.labels.length > 4 ||
            systems.diagram.links?.some((link) => link.some((node) => !systems.diagram.labels[node])) ||
            systems.sources.some((source) => !source?.[1].startsWith("https://")))) {
          throw new Error("Missing OS or CN visual lesson " + id);
        }
        const database = databasePath.get(id);
        if ((area === "db" || area === "hibernate") &&
          (!database || !database.lesson || !database.pitfall || !database.interview ||
            database.sources.some((source) => !source?.[1].startsWith("https://")) ||
            database.diagram.labels.length > 4 || !database.diagram.result)) {
          throw new Error("Missing database visual lesson " + id);
        }
        const ref = visual?.reference ?? (sourceKey ? existing[sourceKey] : null);
        if ((sourceKey || visual) && (!ref || !verified.has(ref)))
          throw new Error("Unknown reviewed source for " + id);
        const lesson = devops ?? design ?? spring ?? systems ?? database ?? visual;
        if (!lesson) throw new Error("Missing accessible visual lesson " + id);
        const interactive = Boolean(devops?.lab ?? design?.lab ?? spring?.lab ?? systems?.lab ?? visual?.focus) || databaseLabs.has(id) || !!pilotFor(id);
        return {
          id, name, title: database?.name ?? ("title" in lesson ? lesson.title : name),
          prompt: "prompt" in lesson ? lesson.prompt : lesson.interview, referenceText: "principle" in lesson ? lesson.principle : "lesson" in lesson ? lesson.lesson : lesson.explanation,
          objective, interview, prereqs, interactive, diagram: "diagram" in lesson ? lesson.diagram : lesson.visual,
          route: conceptRoute(id), reference: ref ?? null,
        };
      });
    if (concepts.length !== target)
      throw new Error(
        title + " expected " + target + " concepts, got " + concepts.length,
      );
    return { area: String(area), title: String(title), concepts };
  });
  groups.push({area:"frontend",title:"Frontend Engineering",concepts:frontendConcepts.map((lesson)=>{
    if(!studioFor(lesson.id)) throw new Error("Missing protected edition for " + lesson.id);
    return {
      id:lesson.id, name:lesson.title, title:lesson.title, prompt:lesson.interview, referenceText:lesson.why,
      objective:lesson.objective, interview:"practical", prereqs:lesson.prerequisites, interactive:true,
      diagram:lesson.diagram, route:conceptRoute(lesson.id), reference:null,
    };
  })});
  const concepts = groups.flatMap((group) => group.concepts);
  const byId = new Map(concepts.map((concept) => [concept.id, concept]));
  if (byId.size !== concepts.length)
    throw new Error("Duplicate concept identity");
  const done = new Set<string>();
  function check(id: string, path: Set<string>) {
    if (done.has(id)) return;
    if (path.has(id)) throw new Error("Curriculum prerequisite cycle at " + id);
    const concept = byId.get(id);
    if (!concept) throw new Error("Unknown prerequisite " + id);
    for (const ref of concept.prereqs) check(ref, new Set([...path, id]));
    done.add(id);
  }
  for (const id of byId.keys()) check(id, new Set());

  for (const path of learningPaths) {
    if (new Set(path.lessons).size !== path.lessons.length || path.lessons.some((id) => !byId.has(id))) {
      throw new Error("Invalid study path " + path.name);
    }
  }
  if (new Set(concepts.map(({ route }) => route)).size !== concepts.length) throw new Error("Duplicate learning route");
  const index = groups.map(({area,title,concepts}) => ({
    area,title,
    concepts: concepts.map(({id,name,title,interactive}) => ({id,name,title,interactive})),
  }));
  const markdown = [
    "## CareerOS theory concept map",
    "",
    `${concepts.length} planned objectives across ${groups.length} subjects. ${concepts.length} map to authored, reviewed and locally available visual material. All routes use the same local preview.`,
    "",
    "The presentation column describes available modes. A visual objective can share a written reference with other objectives. The integrated Java capstones remain linked above.",
    "",
    "| Subject | Objectives | Authored and reviewed | Planned |",
    "| --- | ---: | ---: | ---: |",
    ...groups.map(({ title, concepts: rows }) => {
      return `| ${title} | ${rows.length} | ${rows.length} | 0 |`;
    }),
    "",
    ...groups.flatMap(({ title, concepts: rows }) => [
      "### " + title,
      "",
      "| Stable ID | Concept and learning objective | Prerequisites | Presentation | Interview relevance | Authorship, review and availability |",
      "| --- | --- | --- | --- | --- | --- |",
      ...rows.map(
        ({ id, name, objective, prereqs, interview, reference, route, interactive }) =>
          `| \`${id}\` | **${name}.** ${objective}. | ${prereqs.map((key) => "`" + key + "`").join(", ") || "—"} | ${interactive ? "Walkthrough and experiment" : "Visual overview and revision"} | ${interview} | [Visual path](http://127.0.0.1:${curriculumPort}/${route})${reference ? " · practice in `" + reference + "`" : ""} |`,
      ),
      "",
    ]),
  ];
  return { markdown, index, interviewCatalog:concepts.map(({id,prompt,referenceText,interview,route,prereqs})=>({id,prompt,referenceText,level:interview,route,prereqs})), tutorCatalog: concepts.map(({id,name,objective,route,prereqs,diagram})=>({id,name,objective,route,prereqs,diagram})) };
}
