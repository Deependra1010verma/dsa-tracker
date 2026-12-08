import type { Position } from "../api/theory/contract";

export type PlayerPractice = {
  initial: Position | null;
  recall: Record<string, string>;
  predictions: Record<string, { choice: number }>;
  recallExposed: boolean;
  onPosition: (position: Position) => void;
  onRecall: (id: string, value: string) => void;
  onPredict: (id: string, choice: number) => void;
  onRevealRecall: () => void;
};
