export const locksRecall = {
  titles: {
    diagram: "Rebuild a wait cycle",
    interview: "Explain a waiting worker",
    transfer: "Reconcile two dispatch lanes",
    delayed: "",
  },
  questions: [
    "What does X hold? Enter the resource name.",
    "Who owns the requested Invoice lock? Enter worker X or worker Y.",
    "What is X waiting for? Enter the resource name.",
    "Is there a cycle? Enter yes or no.",
  ],
  rubric: [
    "I named the held resources and the requested resources.",
    "I could draw an edge from each waiter to the owner.",
    "I explained why a blocked worker is not enough for a deadlock.",
    "I stated the four necessary conditions.",
    "I explained how consistent order removes one condition.",
    "I separated deadlock from starvation or livelock.",
  ],
};
