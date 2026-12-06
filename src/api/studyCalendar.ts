const ONE_DAY_MS = 86_400_000;

export function validStudyTimeZone(value: string) {
  if (!value || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function studyDayKey(date: Date, timeZone?: string) {
  return date.toLocaleDateString("en-CA", { timeZone });
}

// Even on a daylight-saving transition, two instants of the same civil day
// lie within this window. The indexed range narrows the legacy lookup first.
export function studyDaySearchWindow(date: Date) {
  return { $gte: new Date(+date - 2 * ONE_DAY_MS), $lte: new Date(+date + 2 * ONE_DAY_MS) };
}
