// Shared names and public projections. Content and grading stay server-side.
export type ChallengeAction = "blind-hint" | "blind-answer" | "open-transfer" | "transfer-hint" | "show-solution" | "transfer-answer";
export type ChallengeCommand = {
  operationId: string; revision: number; action: ChallengeAction;
  preAnswerConfidence?: "confident" | "uncertain"; choice?: string; output?: string; reasoning?: string;
};
export type ChallengeStage = "blind" | "ready" | "transfer" | "complete";
export type ChallengeSummary = {
  id: string; seed: number; stage: ChallengeStage; revision: number;
};
type Answer = {
  correct: boolean; assisted: boolean; choice: string; expectedChoice: string; reasoning?: string; explanation: string;
};
export type ChallengeView = ChallengeSummary & {
  practiceOnly: boolean;
  blind: { prompt: string; choices: readonly { id: string; label: string }[]; hint?: string; answer?: Answer };
  transfer?: {
    prompt: string; choices: readonly { id: string; label: string }[]; input: string; hint?: string;
    answer?: Answer & { output: string; heldOut: boolean };
    solution?: { expected: string; source: string; complexity: string; explanation: string; edgeCases: readonly { input: string; output: string }[] };
  };
};


export type MasteryAssessment = {
  state: "insufficient" | "developing" | "needs-practice" | "demonstrated";
  next: "revision" | "reattempt" | "blind" | "transfer" | "maintain";
  reason: string;
  counts: {
    independent: number; assisted: number; delayedRecall: number; blind: number; transfer: number;
    repeatedLabels: number; observed: number; judgeVerified: number; localReported: number;
  };
  requirements: { text: string; met: boolean }[];
};
export type ChallengeAnchorView = {
  id: string; title: string; assessment: MasteryAssessment;
  attempts: { id: string; outcome: string; finishedAt: string }[];
  sessions: ChallengeSummary[];
};
