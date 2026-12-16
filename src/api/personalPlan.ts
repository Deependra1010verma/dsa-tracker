export const planKeys = ["set1", "set2", "set3", "set4"].map(
  (set) => "personal-practice:" + set,
);
export function planSet(key: string) {
  return planKeys.includes(key)
    ? key.slice("personal-practice:".length)
    : undefined;
}
export type PersonalPlan = {
  version: 1;
  set: string;
  targets: Record<string, number>;
  collections: { name: string; ids: string[] }[];
};

export const monthPattern = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;
export const planLimit = 256 * 1024;
export function checkPlan(raw: string, set: string): PersonalPlan {
  const invalid = new Error(
    "Check the file version, problem set and plan limits.",
  );
  if (new Blob([raw]).size > planLimit) throw invalid;
  const plan: PersonalPlan = JSON.parse(raw);
  if (
    Object.keys(plan).length !== 4 ||
    plan.version !== 1 ||
    plan.set !== set ||
    !plan.targets ||
    typeof plan.targets !== "object" ||
    Array.isArray(plan.targets) ||
    Object.entries(plan.targets).some(
      ([month, n]) =>
        !monthPattern.test(month) || !Number.isInteger(n) || n < 1 || n > 9999,
    ) ||
    !Array.isArray(plan.collections) ||
    plan.collections.length > 100
  )
    throw invalid;
  const names = new Set<string>();
  const collections = plan.collections.map((entry) => {
    const { name, ids } = entry;
    if (
      Object.keys(entry).length !== 2 ||
      typeof name !== "string" ||
      !name.trim() ||
      name !== name.trim() ||
      name.length > 60 ||
      names.has(name.toLowerCase()) ||
      !Array.isArray(ids) ||
      new Set(ids).size !== ids.length ||
      ids.some((id) => typeof id !== "string" || !id || id.length > 256)
    )
      throw invalid;
    names.add(name.toLowerCase());
    return { name, ids };
  });
  return { version: 1, set, targets: plan.targets, collections };
}
