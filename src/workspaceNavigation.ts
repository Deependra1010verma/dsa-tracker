export type Destination = { label: string; href: string };

export const workspaces = [
  { id: "today", label: "Today", destinations: [
    { label: "Home", href: "#home" },
    { label: "Study Tutor", href: "#tutor" },
    { label: "Study planner", href: "#career/planner" },
    { label: "Due revision", href: "#revision" },
    { label: "Activity", href: "#activity" },
    { label: "Study notes", href: "#notes" },
  ] },
  { id: "dsa", label: "DSA", destinations: [
    { label: "Problems & roadmap", href: "#dsa/problems" },
    { label: "DSA overview", href: "#dsa" },
    { label: "Pattern Intelligence", href: "#dsa/patterns" },
    { label: "Mixed practice & transfer", href: "#dsa/mixed" },
    { label: "Mistake Intelligence", href: "#dsa/mistakes" },
    { label: "Revision", href: "#dsa/revision" },
    { label: "Bookmarks", href: "#dsa/bookmarks" },
    { label: "Collections & targets", href: "#dsa/collections" },
  ] },
  { id: "theory", label: "Learn", destinations: [
    { label: "Learn", href: "#learn" },
    { label: "Theory Studio", href: "#theory" },
    { label: "Curriculum", href: "#theory/curriculum" },
    { label: "Knowledge map", href: "#knowledge" },
    { label: "Java Collections", href: "#learn/collections" },
    { label: "Core Java", href: "#learn/java" },
  ] },
  { id: "practice", label: "Practice", destinations: [
    { label: "Practice Hub", href: "#practice" },
    { label: "Interview Lab", href: "#career/interviews" },
    { label: "DSA interviews", href: "#dsa/interview" },
    { label: "Company Assessment Lab", href: "#engineering?path=investigation" },
    { label: "Engineering Lab", href: "#engineering" },
    { label: "Assessment sessions", href: "#career/assessments" },
  ] },
  { id: "career", label: "Career", destinations: [
    { label: "Mission control", href: "#career/mission" },
    { label: "Career Center", href: "#career/mission/review" },
    { label: "Project Studio", href: "#career/projects" },
  ] },
] as const;

export type WorkspaceId = typeof workspaces[number]["id"];

export const workspaceCommands = workspaces.flatMap(({ label, destinations }) =>
  (destinations as readonly Destination[]).map(destination => ({
    ...destination,
    workspace: label,
  })),
);

export const navigationAliases: Readonly<Record<string, string>> = {
  "#activity": "revision",
  "#notes": "general_notes",
  "#dsa/problems": "all",
  "#dsa/patterns": "dsa_patterns",
  "#dsa/mistakes": "dsa_mistakes",
  "#dsa/revision": "revision",
  "#dsa/bookmarks": "all",
  "#dsa/collections": "all",
  "#learn/collections": "java_collections",
  "#learn/java": "java-values-and-methods@1",
};

const defaultPages: Readonly<Record<string, string>> = {
  home: "#home",
  settings: "#home",
  tutor: "#tutor",
  tutor_challenge: "#dsa/patterns",
  general_notes: "#notes",
  theory: "#theory",
  knowledge: "#knowledge",
  engineering: "#engineering",
  dsa_patterns: "#dsa/patterns",
  dsa_mistakes: "#dsa/mistakes",
  mixed_practice: "#dsa/mixed",
  practice: "#practice",
  dsa_interview: "#dsa/interview",
  java_interview: "#career/interviews",
  core_java_interview: "#career/interviews",
  career_interviews: "#career/interviews",
  career_assessments: "#career/assessments",
  career_mission: "#career/mission",
  career_projects: "#career/projects",
  career_planner: "#career/planner",
  revision: "#revision",
};

export function workspaceLocation(topic: string, hash: string, javaActive: boolean) {
  const exact = workspaces.find(workspace => workspace.destinations.some(destination => destination.href === hash));
  if (exact) return { workspace: exact.id, page: hash };
  const page = hash.startsWith("#practice?") ? "#practice" : /^#learn\/(subject|topic)\//.test(hash) ? "#learn" :
    hash.startsWith("#theory/") ? "#theory" :
    /^#knowledge[/?]/.test(hash) ? "#knowledge" :
    /^#engineering[/?]/.test(hash) ? "#engineering" :
    hash.startsWith("#career/projects/") ? "#career/projects" :
    hash.startsWith("#career/mission/") ? "#career/mission/review" :
    hash.startsWith("#career/planner?") ? "#career/planner" :
    hash.startsWith("#career/interviews/") ? "#career/interviews" :
    hash.startsWith("#dsa/mixed?") ? "#dsa/mixed" :
    hash.startsWith("#tutor/challenge/") ? "#dsa/patterns" :
    javaActive ? (topic.startsWith("java_") ? "#learn/collections" : "#learn/java") :
    Object.hasOwn(defaultPages, topic) ? defaultPages[topic] : "#dsa/problems";
  return { workspace: workspaces.find(workspace => workspace.destinations.some(destination => destination.href === page))!.id, page: topic === "settings" ? "" : page };
}
