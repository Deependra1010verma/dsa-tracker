const ONE_DAY_MS = 86_400_000;

// ICU formatters hold native allocations. Cache only formatters for explicit
// zones, never a day value, so DST and midnight remain live.
export function zoneFormatter(options: Intl.DateTimeFormatOptions) {
  const cache = new Map<string, Intl.DateTimeFormat>();
  return (timeZone: string) => {
    const previous = cache.get(timeZone);
    if (previous) return previous;
    const value = new Intl.DateTimeFormat("en-CA", { ...options, timeZone });
    if (cache.size >= 16) cache.delete(cache.keys().next().value!);
    cache.set(timeZone, value);
    return value;
  };
}
const dateOnly = zoneFormatter({});
export function validStudyTimeZone(value: string) {
  if (!value || value.length > 64) return false;
  try {
    dateOnly(value);
    return true;
  } catch {
    return false;
  }
}

export function studyDayKey(date: Date, timeZone?: string) {
  if (timeZone && Number.isFinite(+date)) return dateOnly(timeZone).format(date);
  return date.toLocaleDateString("en-CA", { timeZone });
}

// Even on a daylight-saving transition, two instants of the same civil day
// lie within this window. The indexed range narrows the legacy lookup first.
export function studyDaySearchWindow(date: Date) {
  return { $gte: new Date(+date - 2 * ONE_DAY_MS), $lte: new Date(+date + 2 * ONE_DAY_MS) };
}
