import {
  javaConcepts,
  javaPrerequisites,
} from "../src/theory/java/pathContent.js";
import {
  focusFixtures,
  focusLessons,
} from "../src/theory/java/focusContent.js";
import { questionBank } from "../src/api/interview/javaCollections.js";
import { coreQuestionBank } from "../src/api/interview/coreJava.js";
import { lessons } from "../src/api/learning/lessons.js";

export function validateJavaPath() {
  const available = new Map(
    javaConcepts.map((concept) => [concept.id, concept]),
  );
  const errors: string[] = [];
  if (
    available.size !== javaConcepts.length ||
    available.size !== javaPrerequisites.size
  ) {
    errors.push(
      "The Java visual path must contain one unique entry for each Java or OOP objective.",
    );
  }
  for (const id of javaPrerequisites.keys()) {
    if (!available.has(id)) errors.push("Missing Java visual objective " + id);
  }
  const bank = [...coreQuestionBank, ...questionBank];
  for (const concept of javaConcepts) {
    const {
      id,
      focus,
      visual,
      reference,
      principle,
      misconception,
      sources,
      prompt,
    } = concept;
    if (
      !javaPrerequisites.has(id) ||
      !principle ||
      !misconception ||
      !prompt ||
      !sources.length ||
      sources.some((item) => !item?.[1].startsWith("https://")) ||
      !lessons[reference] ||
      !bank.some((question) => question.topic === reference) ||
      !visual.labels.length ||
      visual.labels.length > 4 ||
      !visual.result ||
      visual.links?.some((link) => link.some((index) => !visual.labels[index]))
    ) {
      errors.push(
        "Missing instruction, visual, practice or reference for " + id,
      );
    }
    if (focus && !Object.hasOwn(focusLessons, focus))
      errors.push("Missing walkthrough for " + id);
  }
  for (const { title, chapters, experiment } of Object.values(focusLessons)) {
    if (
      chapters.length < 2 ||
      chapters.some(
        (chapter) =>
          !chapter.en ||
          !chapter.hinglish ||
          !chapter.code ||
          chapter.seconds <= 0 ||
          chapter.diagram.labels.length > 4 ||
          chapter.diagram.links?.some((link) =>
            link.some((index) => !chapter.diagram.labels[index]),
          ),
      )
    )
      errors.push("Invalid timed chapter in " + title);
    for (const variant of experiment.cases) {
      const fixture =
        focusFixtures[variant.fixture as keyof typeof focusFixtures];
      if (
        !fixture ||
        fixture.expected.compile !== "success" ||
        fixture.expected.output !== variant.answer ||
        !variant.choices.includes(variant.answer)
      ) {
        errors.push("Prediction must match its Java fixture: " + variant.label);
      }
    }
  }
  return errors;
}
