import { capstoneRef, coreCapstoneRef, dsaInterviewRef, type InterviewContent } from "./contract.js";
import { questionBank as collectionsBank, questionGroups as collectionsGroups } from "./javaCollections.js";
import { coreQuestionBank, coreQuestionGroups } from "./coreJava.js";

const banks = {
  [capstoneRef]: { groups: collectionsGroups, questions: new Map(collectionsBank.map((question) => [question.id, question])) },
  [coreCapstoneRef]: { groups: coreQuestionGroups, questions: new Map(coreQuestionBank.map((question) => [question.id, question])) },
};
export const groupsFor = (content: Exclude<InterviewContent, typeof dsaInterviewRef>) => banks[content].groups;
export const questionFor = (content: Exclude<InterviewContent, typeof dsaInterviewRef>, id: string) => banks[content].questions.get(id);
