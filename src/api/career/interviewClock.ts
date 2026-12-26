export function deadline(at: string, minutes: number) {
  return minutes
    ? new Date(Date.parse(at) + minutes * 60000).toISOString()
    : "";
}
export function branchAt<T>(branches: readonly T[], choice?: number) {
  return choice === undefined ? undefined : branches[choice];
}
