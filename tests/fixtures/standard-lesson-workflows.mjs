export function standardLessonWorkflows(lessons, resolveExercise) {
  return lessons.map((lesson) => {
    const objective = lesson.exercises.filter(({ variants }) => ["choice", "output"].includes(variants[0].mode));
    const selected = objective.find(({ variants }) => variants.length === 3) ?? objective[0];
    if (!selected) throw new Error("A standard workflow needs an objective exercise for " + lesson.ref);
    const exerciseId = selected.id;
    const hasSeed = selected.variants.length === 3;
    const seed = hasSeed ? 1 : 0;
    const exercise = resolveExercise(lesson, exerciseId, seed);
    if (!exercise?.expected) throw new Error("A standard workflow needs an objective answer for " + lesson.ref);
    const traces = lesson.content.stages.flatMap(({ title, experiment }) => experiment ? [{ stage: title, experiment }] : []);
    return {
      ref: lesson.ref, title: lesson.content.title, exerciseId, seed, hasSeed, exercise, traces,
      note: "Boundaries · " + lesson.content.title,
    };
  });
}
