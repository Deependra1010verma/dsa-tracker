import { coreRecords } from "./coreRecords.js";
import { coreValues } from "./coreValues.js";
import { coreInterfaces } from "./coreInterfaces.js";
import { coreEnums } from "./coreEnums.js";
import { coreStrings } from "./coreStrings.js";
import { coreExceptions } from "./coreExceptions.js";
import { coreLambdas } from "./coreLambdas.js";
import { coreJvm } from "./coreJvm.js";
import { coreVisibility } from "./coreVisibility.js";
import { coreExecutors } from "./coreExecutors.js";
import type { StandardLesson } from "./standardLesson.js";

export const coreLessons: readonly StandardLesson[] = [
  coreValues, coreRecords, coreInterfaces, coreEnums, coreStrings, coreExceptions, coreLambdas,
  coreJvm, coreVisibility, coreExecutors,
];
