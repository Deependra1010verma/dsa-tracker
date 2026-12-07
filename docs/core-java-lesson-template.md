# Standard Java lesson template

Start with a lightweight catalog row in [coreCatalog.ts](../src/api/learning/coreCatalog.ts). Import the authored descriptor into [coreLessons.ts](../src/api/learning/coreLessons.ts). Keep an installed version readable when changing seed semantics, fixture output or grading.

The example uses one exercise and one positive fixture to show the minimal wiring. A published lesson needs the pack's full progression, review prompts, practice variety, source review and acceptance evidence.

```ts
import { coreLessonCatalog } from "./coreCatalog.js";
import { runExample, type StandardLesson } from "./standardLesson.js";

export const textLesson = {
  ref: coreLessonCatalog.text.ref,
  heading: "Compare string values deliberately.",
  description: "Predict what reference and value comparisons report.",
  prerequisiteRefs: [coreLessonCatalog.values.ref],
  content: {
    id: "java-text",
    version: 1,
    title: coreLessonCatalog.text.title,
    javaRelease: 21,
    license: "MIT",
    prerequisites: "Explain primitive and reference equality.",
    objectives: ["Compare strings by their contents."],
    sources: [
      ["Java SE 21 String.equals", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#equals(java.lang.Object)"],
    ],
    stages: [{
      title: "Compare the text",
      intro: "String.equals compares string contents.",
      example: "Two separately created strings can contain the same text.",
      tradeoff: "Choose a different relation when the domain requires case-insensitive comparison or normalization.",
      diagram: [["Input A", "An independent String"], ["Input B", "Same contents"]],
    }],
    summary: ["Use equals when the intended relation is the same string contents."],
  },
  fixtures: {
    equality: runExample("TextEquality", [
      "class TextEquality {",
      "    public static void main(String[] args) {",
      "        System.out.println(new String(\"ready\").equals(new String(\"ready\")));",
      "    }",
      "}",
    ].join("\n"), "true"),
  },
  exercises: [{
    id: "string-contents",
    variants: [{
      title: "Predict · Compare string contents",
      mode: "output",
      fixture: "equality",
      prompt: "What does the service print when two separately allocated labels contain the same text?",
      explanation: "String.equals checks the characters in each string.",
      recallPrompt: "What can be equal when two String references differ?",
      recallAnswer: "Their string contents.",
    }],
  }],
} satisfies StandardLesson;
```

Use `rejectExample` with a concrete javac diagnostic for negative fixtures. Connect it to a choice question with exactly one correct reason. A prediction trace is optional and can use multiple successful fixtures with distinct scenarios. Supply labeled state snapshots and compare its answer to the fixture output. Use the existing prediction controls instead of an execution service.

For a seeded exercise, provide a tuple of three cases ordered by seed index. Use `response` for ungraded reasoning and `rubric` for explicit self-assessment. Both carry recall prompts and have no expected correctness value. Add the reviewed evidence link in the manifest generator after validation. [Authoring and release workflow](content-authoring.md#standard-lesson-workflow)
