import { genericsExamples, predictionFor, typePlaygroundCases, typeScenario } from "../src/api/learning/javaGenerics.js";
import { verifyJavaTypeFixtures } from "./java-type-fixtures.js";

const cases = typePlaygroundCases();
const fixtures = [...genericsExamples, ...cases.map((scenario, index) => typeScenario(scenario, "TypeCheck" + index))];
const version = verifyJavaTypeFixtures(fixtures);
const counts: Partial<Record<ReturnType<typeof predictionFor>, number>> = {};
for (const { expected } of fixtures) {
  const prediction = predictionFor(expected);
  counts[prediction] = (counts[prediction] ?? 0) + 1;
}
console.log(version + " · " + genericsExamples.length + " examples and " + cases.length + " playground configurations matched");
console.log(JSON.stringify(counts));
