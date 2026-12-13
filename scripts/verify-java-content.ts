import { coreCapstoneRef } from "../src/api/interview/contract.js";
import { coreCaseFixtures } from "../src/api/interview/coreJava.js";
import { coreLessons } from "../src/api/learning/coreLessons.js";
import { collectionLessonReferences, learningReferences } from "../src/api/learning/identity.js";
import { validateCoreInterview } from "./validate-core-interview.js";
import { validateStandardLessons } from "./validate-standard-lessons.js";
import { verifyJavaTypeFixtures } from "./java-type-fixtures.js";

import { focusFixtures } from "../src/theory/java/focusContent.js";
import { javaMicroLessons } from "../src/theory/film/javaMicroContent.js";
import type { JavaTypeFixture } from "../src/api/learning/javaGenerics.js";

const interview = validateCoreInterview();
const errors = [...validateStandardLessons(coreLessons, learningReferences, collectionLessonReferences), ...interview.errors];
if (errors.length) throw new Error(errors.join("\n"));
const ref = process.argv[2];
const interviewOnly = ref === coreCapstoneRef;
const selected = ref ? coreLessons.filter((lesson) => lesson.ref === ref) : coreLessons;
if ((!interviewOnly && selected.length === 0) || process.argv.length > 3)
  throw new Error("Select one installed standard lesson or the Core Java capstone by versioned reference.");
const standardFixtures = selected.flatMap((lesson) => Object.values(lesson.fixtures));
const microFixtures = selected.flatMap(({ ref }): JavaTypeFixture[] => {
  const lesson = javaMicroLessons[ref];
  return lesson ? [{
    className: lesson.className,
    source: lesson.source,
    expected: { compile: "success", warnings: [], output: lesson.output },
  }] : [];
});
const fixtures = interviewOnly ? interview.fixtures : [...standardFixtures, ...microFixtures, ...(ref ? [] : [...Object.values(coreCaseFixtures), ...Object.values(focusFixtures)])];
const start = performance.now();
const version = verifyJavaTypeFixtures(fixtures);
const elapsed = ((performance.now() - start) / 1000).toFixed(2);
const rejected = fixtures.filter(({ expected }) => expected.compile === "error").length;
const scope = interviewOnly ? "Core Java capstone" : selected.length + " standard lessons" + (ref ? "" : " and Core Java capstone");
console.log(version + " · " + scope + ", " + (fixtures.length - rejected) +
  " executable examples and " + rejected + " negative-compilation fixtures matched in " + elapsed + " s");
if (!ref) console.log(interview.fixtures.length + " Core Java capstone code prompts match runnable or diagnostic fixtures");
