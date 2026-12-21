import type { Availability, Rule } from "./contract.js";
export const validDay = (s: unknown): s is string =>
  typeof s === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().startsWith(s + "T");
const clock = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
const formatter = (zone: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
export function localDate(at: Date, zone: string) {
  return formatter(zone).format(at).slice(0, 10);
}
export function dayOffset(day: string, n: number) {
  return new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
}
function active(r: Rule, day: number, t: number) {
  const start = clock(r.start),
    end = clock(r.end);
  return start < end
    ? r.day === day && t >= start && t < end
    : (r.day === day && t >= start) || ((r.day + 1) % 7 === day && t < end);
}
// Walk real UTC minutes so missing and repeated civil hours retain their actual duration.
export function windows(
  a: Availability,
  day: string,
  days: number,
  from: number,
  until = Infinity,
) {
  if (!a.rules.some((r) => r.kind === "Study")) return [];
  const fmt = formatter(a.zone),
    last = dayOffset(day, days),
    result: { start: number; end: number; day: string }[] = [];
  const unavailable = (a.exceptions ?? []).map((x) => ({
    ...x,
    next: dayOffset(x.date, 1),
    start: clock(x.start),
    end: clock(x.end),
  }));
  for (
    let t = Math.max(
      Date.parse(day) - 14 * 3600000,
      Math.ceil(from / 60000) * 60000,
    );
    t < Math.min(until, Date.parse(last) + 12 * 3600000);
    t += 60000
  ) {
    const local = fmt.format(t),
      date = local.slice(0, 10);
    if (date < day || date >= last || a.blackouts.includes(date)) continue;
    const w = new Date(date).getUTCDay(),
      minute = clock(local.slice(-5));
    if (
      unavailable.some((x) =>
        x.start < x.end
          ? date === x.date && minute >= x.start && minute < x.end
          : (date === x.date && minute >= x.start) ||
            (date === x.next && minute < x.end),
      )
    )
      continue;
    const rules = a.rules.filter((r) => active(r, w, minute));
    if (!rules.length || rules.some((r) => r.kind !== "Study")) continue;
    const prev = result.at(-1);
    if (prev?.end === t && prev.day === date) prev.end += 60000;
    else result.push({ start: t, end: t + 60000, day: date });
  }
  return result;
}

import type {Roadmap,State} from "./contract.js";
type Schedule=Pick<State,"roadmap"|"availability">;
export function road(s:Schedule):Roadmap{return s.roadmap??{target:"2027-12-31",horizon:"2030-12-31",focus:"backend",weekend:s.availability.minutes,diagnostic:false}}
export function limit(s:Schedule,date:string){
 const p=road(s);
 return p.override?.day===date?p.override.minutes:[0,6].includes(new Date(date).getUTCDay())?p.weekend:s.availability.minutes;
}
