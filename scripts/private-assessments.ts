import type { Plugin } from "vite";

// Checked on the resolved graph, before tree shaking or bundling.
export const privateModules = [
  "boot/incidents","boot/cases","boot/services","boot/project","boot/scenario","boot/engine","boot/gateway",
  "persistence/scenario","persistence/business","persistence/cases","persistence/domains","persistence/project","persistence/worker","persistence/provider","persistence/engine",
  "postgres/engine","postgres/worker","postgres/routes","postgres/cases","postgres/container","postgres/sessions","postgres/provider","postgres/records","execution/design","execution/desks","execution/patternLab","execution/extensions","execution/provider","execution/practice","execution/java","execution/worker","execution/sandbox","execution/records","execution/routes",
  "learning/practiceCatalog", "learning/practiceEvidence", "learning/hubStore", "learning/keyWork", "learning/keyFeedback", "learning/keyBuild", "learning/questions", "learning/progress",
  "career/machineCases","career/machineContract","theory/patternFeedback","career/assessment", "career/external", "career/defenses", "career/defense", "career/domain", "career/questions", "career/rubrics", "career/legacyTeaching", "career/routes",
  "interview/banks", "interview/javaCollections", "interview/coreJava", "interview/dsa", "interview/record",
  "dsaChallenge/rotationFeedback", "dsaChallenge/mixedFeedback", "dsaChallenge/deck", "dsaChallenge/content", "dsaChallenge/expanded", "dsaChallenge/session",
  "engineering/judgment","engineering/work","engineering/operations","engineering/backend","engineering/investigations","engineering/production","engineering/cases","engineering/service","engineering/routes","engineering/projection",
  "knowledge/catalog","knowledge/curriculum","knowledge/episodes","knowledge/evidence","knowledge/reason","knowledge/map",
  "theory/reassessment", "theory/foundationCases", "theory/advancedCases", "theory/runtimeCases",
  "theory/persistenceRecovery", "theory/springRecovery", "theory/systemsRecovery", "theory/designRecovery", "theory/frontendRecovery",
  "theory/sqlFixtures","theory/*Feedback", "auth",
];
// The development frontend shares a checkout with compiled API files and operator evidence.
export const privateFiles = [
  "**/*.env", "**/*.env.*", "**/.envrc", "**/.envrc.*", "**/*.{key,p12,pfx}",
  "**/{backups,dump,local-db,CareerOS-Recovery}/**", "**/*.{bson,wt,archive,partial}", "**/*.{bson,archive}.gz",
  "**/personal-practice*.json", "**/last-ticket-*.json",
  "**/dsa-tracker-backup-*.json", "**/dsa-workspace-v*.json", "**/workspace-v*.json", "**/WiredTiger*", "**/mongod.log*",
  "**/dist/api/**", "**/docs/**", "**/tests/**", "**/scripts/**",
  ...privateModules.map(path => "**/src/api/" + path + ".*"),
];
export function assessmentBoundary(): Plugin {
  return {
    name: "server-assessment-boundary",
    moduleParsed(info) {
      const path = info.id.replaceAll("\\", "/").split("/src/api/")[1]?.split("?")[0]?.replace(/\.[cm]?[jt]sx?$/, "");
      if (path && (privateModules.includes(path) || /^theory\/[^/]*Feedback$/.test(path)))
        this.error("Private assessment module included in a browser dependency graph: " + path);
    },
  };
}
