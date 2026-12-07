import { resolveStandardExercise, type StandardLesson } from "../src/api/learning/standardLesson.js";
import { maxAnswerLength } from "../src/api/learning/record.js";

const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const safeSource = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !!url.hostname && !url.username && !url.password;
  } catch { return false; }
};
const clean = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();
const nonEmpty = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

export function validateStandardLessons(lessons: readonly StandardLesson[], installed: readonly string[], otherLessonRefs: readonly string[] = []) {
  const errors: string[] = [];
  if (new Set(installed).size !== installed.length) errors.push("Duplicate content identity in the catalog.");
  const refs = new Set(otherLessonRefs);
  const questions = new Map<string, string>();
  const graph = new Map<string, readonly string[]>();
  const fixtureClasses = new Set<string>();
  for (const lesson of lessons) {
    const { ref, content } = lesson;
    const issue = (message: string) => errors.push(ref + " · " + message);
    if (!slug.test(content.id) || !Number.isSafeInteger(content.version) || content.version < 1 ||
      ref !== content.id + "@" + content.version || refs.has(ref)) issue("Invalid or duplicate content identity/version.");
    refs.add(ref);
    graph.set(ref, lesson.prerequisiteRefs);
    if (!nonEmpty(content.title) || !nonEmpty(lesson.heading) || !nonEmpty(lesson.description) ||
      !nonEmpty(content.prerequisites) || content.javaRelease !== 21 || content.license !== "MIT" ||
      !content.objectives.length || !content.objectives.every(nonEmpty) ||
      !content.summary.length || !content.summary.every(nonEmpty)) issue("Missing or invalid title, objectives, license, release or summary.");
    if (!content.sources.length || content.sources.some(([label, url]) => !nonEmpty(label) || !safeSource(url)) ||
      new Set(content.sources.map(([, url]) => url)).size !== content.sources.length) issue("Sources require unique HTTPS URLs and descriptive labels.");
    if (new Set(lesson.prerequisiteRefs).size !== lesson.prerequisiteRefs.length) issue("Duplicate prerequisite.");
    for (const [id, example] of Object.entries(lesson.fixtures)) {
      if (!/^[A-Za-z][A-Za-z0-9]*$/.test(example.className) || !nonEmpty(example.source) || fixtureClasses.has(example.className))
        issue("Invalid or duplicate Java fixture class for " + id + ".");
      fixtureClasses.add(example.className);
      const expected = example.expected;
      if (expected.compile === "error" ? !/^compiler\.err\.[\w.]+$/.test(expected.diagnostic) :
        expected.compile !== "success" || typeof expected.output !== "string" || !Array.isArray(expected.warnings) ||
        !expected.warnings.every((warning) => /^compiler\.warn\.[\w.]+$/.test(warning))) issue("Invalid Java fixture expectation for " + id + ".");
    }
    const used = new Set<string>();
    const stages = new Set<string>();
    if (!content.stages.length) issue("No stages.");
    for (const { title, intro, example, tradeoff, diagram, experiment } of content.stages) {
      if (![title, intro, example, tradeoff].every(nonEmpty) || stages.has(clean(title))) issue("Missing or duplicate stage content.");
      stages.add(clean(title));
      if (diagram && (!diagram.length || diagram.some((pair) => pair.length !== 2 || !pair.every(nonEmpty)) ||
        new Set(diagram.map(([label]) => clean(label))).size !== diagram.length)) issue("Invalid diagram " + title + ".");
      if (!experiment) continue;
      if (![experiment.title, experiment.prompt, experiment.assumptions].every(nonEmpty) || !experiment.cases.length)
        issue("Invalid experiment " + title + ".");
      const labels = new Set<string>();
      for (const { label, fixture, choices, answer, steps } of experiment.cases) {
        used.add(fixture);
        const expected = lesson.fixtures[fixture]?.expected;
        if (!nonEmpty(label) || labels.has(clean(label)) || !steps.length ||
          steps.some((pair) => pair.length !== 2 || !pair.every(nonEmpty)) ||
          !validOptions(choices, answer) || expected?.compile !== "success" || expected.exception || expected.output !== answer)
          issue("Invalid experiment case or mismatched output for " + label + ".");
        labels.add(clean(label));
      }
    }
    const ids = new Set<string>();
    let seeded = 0;
    if (!lesson.exercises.length) issue("No exercises.");
    for (const { id, variants } of lesson.exercises) {
      if (!slug.test(id) || ids.has(id)) issue("Invalid or duplicate exercise identity " + id + ".");
      ids.add(id);
      if (variants.length === 3) seeded++;
      else if (variants.length !== 1) issue("Expected one or three variants for " + id + ".");
      for (const [seed, authored] of variants.entries()) {
        const label = ref + "/" + id + "/" + seed;
        const question = resolveStandardExercise(lesson, id, seed);
        if (!question || ![question.title, question.prompt, question.recallPrompt, question.recallAnswer].every(nonEmpty)) {
          issue("Incomplete exercise " + label + "."); continue;
        }
        if (JSON.stringify(question) !== JSON.stringify(resolveStandardExercise(lesson, id, seed))) issue("Unstable seed " + label + ".");
        const example = authored.fixture ? lesson.fixtures[authored.fixture] : undefined;
        if (authored.fixture) {
          used.add(authored.fixture);
          if (!example || authored.source) issue("Invalid fixture link for " + label + ".");
        } else if (authored.source) issue("Java source needs a fixture for " + label + ".");
        if (!["choice", "output", "response", "rubric"].includes(question.mode)) issue("Unsupported evidence type for " + label + ".");
        if (question.mode === "choice") {
          if (!nonEmpty(question.expected) || !validOptions(question.options, question.expected)) issue("Invalid choice answer for " + label + ".");
        } else if (question.mode === "output") {
          if (!nonEmpty(question.expected) || question.expected.length > maxAnswerLength || question.options || authored.expected !== undefined ||
            example?.expected.compile !== "success" || !!example.expected.exception) issue("Output answer needs a matching successful fixture for " + label + ".");
        } else if (question.expected !== undefined || (question.mode === "response" ? !!question.options : !validOptions(question.options))) {
          issue("Written responses and self-ratings must stay ungraded for " + label + ".");
        }
        const source = example ? example.source.replaceAll(example.className, "<program>") : "";
        const signature = clean(question.prompt) + "\n" + source.replace(/\s+/g, " ").trim();
        const duplicate = questions.get(signature);
        if (duplicate) issue("Duplicate question " + label + " and " + duplicate + ".");
        questions.set(signature, label);
      }
    }
    if (seeded > 1) issue("The standard practice picker supports one three-variant exercise per lesson.");
    for (const id of Object.keys(lesson.fixtures)) if (!used.has(id)) issue("Unlinked fixture " + id + ".");
  }
  for (const ref of installed) if (!refs.has(ref)) errors.push("Missing definition for catalog reference " + ref + ".");
  for (const ref of refs) if (!installed.includes(ref)) errors.push("Published definition absent from catalog " + ref + ".");
  for (const { ref, relatedRefs = [] } of lessons) {
    if (new Set(relatedRefs).size !== relatedRefs.length || relatedRefs.some((related) => related === ref || !refs.has(related)))
      errors.push("Invalid related lesson links for " + ref + ".");
  }
  const complete = new Set<string>();
  const active: string[] = [];
  function visit(ref: string) {
    if (active.includes(ref)) { errors.push("Prerequisite cycle " + [...active, ref].join(" → ") + "."); return; }
    if (complete.has(ref)) return;
    active.push(ref);
    for (const prerequisite of graph.get(ref) ?? []) {
      if (!refs.has(prerequisite)) errors.push("Unknown prerequisite " + prerequisite + " for " + ref + ".");
      else visit(prerequisite);
    }
    active.pop();
    complete.add(ref);
  }
  for (const ref of graph.keys()) visit(ref);
  return errors;
}

function validOptions(choices?: readonly string[], answer?: string) {
  return !!choices && choices.length >= 2 && choices.every((choice) => nonEmpty(choice) && choice.length <= maxAnswerLength) &&
    new Set(choices.map(clean)).size === choices.length && (answer === undefined || choices.includes(answer));
}
