import { coreQuestionBank, coreCaseFixtures, coreQuestionGroups } from "../src/api/interview/coreJava.js";
import { questionBank as collectionsBank } from "../src/api/interview/javaCollections.js";
import { coreCapstoneRef, interviewCurricula, modes, type InterviewMode } from "../src/api/interview/contract.js";
import { planQuestions } from "../src/api/interview/bank.js";
import { coreLessonEntries } from "../src/api/learning/coreCatalog.js";
import { coreLessons } from "../src/api/learning/coreLessons.js";
import type { JavaTypeFixture } from "../src/api/learning/javaGenerics.js";

export function validateCoreInterview() {
  const errors: string[] = [];
  const fixtures: JavaTypeFixture[] = [];
  const topics = new Set(coreLessonEntries.map(({ ref }) => ref));
  const fromCollections = new Set(collectionsBank.map(({ id }) => id));
  if (coreQuestionGroups.length !== interviewCurricula[coreCapstoneRef].questionCount || coreQuestionBank.length < 50 || coreQuestionBank.length > 70) {
    errors.push("Core Java interview coverage does not match the curriculum.");
  }
  const ids = new Set<string>();
  const prompts = new Set<string>();
  for (const group of coreQuestionGroups) {
    const ref = group[0]?.topic;
    const lesson = coreLessons.find(({ ref: candidate }) => candidate === ref);
    if (!lesson || !topics.delete(lesson.ref) || group.some(({ topic }) => topic !== ref)) {
      errors.push("A Core Java interview group needs a unique, known primary lesson.");
      continue;
    }
    for (const role of ["foundation", "advanced", "case"] as const) {
      if (!group.some((question) => question.role === role)) errors.push("Missing " + role + " candidate for " + ref);
    }
    if (group[3]?.role !== "follow-up") errors.push("Missing interview follow-up for " + ref);
    for (const question of group) {
      const { id, source, expected, options, mode, from, role } = question;
      const normalized = question.prompt.replace(/\s+/g, " ").trim().toLowerCase();
      if (ids.has(id) || fromCollections.has(id) || prompts.has(normalized) || !normalized) errors.push("Duplicate or empty question " + id);
      ids.add(id);
      prompts.add(normalized);
      if (!question.title || !question.explanation || !question.sourceUrls.length ||
          question.sourceUrls.some((url) => !/^https:\/\/(docs\.oracle\.com|openjdk\.org|(?:github\.com|raw\.githubusercontent\.com)\/openjdk)\//.test(url))) {
        errors.push("Missing or unsupported source metadata for " + id);
      }
      const personal = mode === "rubric" || mode === "response";
      if (personal !== (role === "follow-up") || (personal ? expected !== undefined || question.followUps?.length !== 3 : !expected || !question.mistake)) {
        errors.push("Missing or inconsistent interview evidence for " + id);
      }
      if (mode === "choice" && (!options || new Set(options).size !== options.length || options.filter((option) => option === expected).length !== 1)) {
        errors.push("Invalid objective choices for " + id);
      }
      if (mode === "rubric" && (!options || options.length < 2)) errors.push("Missing rubric choices for " + id);
      if (!source && !from && mode !== "output") continue;
      const reused = from && lesson.exercises.find(({ id: exerciseId }) => exerciseId === from.exercise)?.variants[from.seed];
      const fixture = reused?.fixture ? lesson.fixtures[reused.fixture] : Object.values(coreCaseFixtures).find((item) => item.source === source);
      if (!fixture || fixture.source !== source || (mode === "output" && (fixture.expected.compile !== "success" || fixture.expected.output !== expected))) {
        errors.push("No matching JDK fixture for " + id);
      } else fixtures.push(fixture);
    }
  }
  if (topics.size) errors.push("Missing Core Java lesson topics: " + [...topics].join(", "));
  for (const mode of Object.keys(modes) as InterviewMode[]) for (const seed of [0, 23, 2_147_483_647]) {
    const selected = planQuestions(coreQuestionGroups, mode, seed, []);
    if (new Set(selected.map((id) => coreQuestionBank.find((question) => question.id === id)?.topic)).size !== coreQuestionGroups.length) {
      errors.push("Core Java plan lacks topic coverage for " + mode + "/" + seed);
    }
  }
  return { errors, fixtures };
}
