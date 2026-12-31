// Zeit-Helfer: gespeichert wird UTC, angezeigt und gerechnet in Europe/Berlin.
// Ein "Tag" ist überall ein String 'YYYY-MM-DD' (Berliner Kalenderdatum).

export const TZ = "Europe/Berlin";

const partsFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export type BerlinParts = { y: number; m: number; d: number; h: number; mi: number; s: number };

export function berlinParts(date: Date): BerlinParts {
  const p: Record<string, number> = {};
  for (const part of partsFmt.formatToParts(date)) {
    if (part.type !== "literal") p[part.type] = Number(part.value);
  }
  return { y: p.year, m: p.month, d: p.day, h: p.hour, mi: p.minute, s: p.second };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Berliner Kalenderdatum eines Zeitpunkts */
export function berlinDay(date: Date | string): string {
  const p = berlinParts(new Date(date));
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}

/** Uhrzeit 'HH:MM' in Berliner Zeit */
export function berlinTime(date: Date | string): string {
  const p = berlinParts(new Date(date));
  return `${pad(p.h)}:${pad(p.mi)}`;
}

/** Minuten seit Mitternacht (Berlin) */
export function berlinMinutes(date: Date | string): number {
  const p = berlinParts(new Date(date));
  return p.h * 60 + p.mi;
}

/** Abstand Berlin–UTC in Minuten zu einem Zeitpunkt (60 oder 120) */
function offsetMinutes(utcMs: number): number {
  const p = berlinParts(new Date(utcMs));
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s);
  return Math.round((asUtc - utcMs) / 60000);
}

/** Berliner Ortszeit (Tag + 'HH:MM') -> echter Zeitpunkt */
export function berlinToDate(day: string, time = "00:00"): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const naive = Date.UTC(y, m - 1, d, h, mi);
  let utc = naive - offsetMinutes(naive) * 60000;
  // zweiter Durchlauf für Zeiten direkt an der Umstellung
  utc = naive - offsetMinutes(utc) * 60000;
  return new Date(utc);
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** ISO-Wochentag: 1 = Montag … 7 = Sonntag */
export function isoWeekday(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return wd === 0 ? 7 : wd;
}

export function weekStart(day: string): string {
  return addDays(day, 1 - isoWeekday(day));
}

/** ISO-Kalenderwoche */
export function isoWeek(day: string): { year: number; week: number } {
  const thursday = addDays(day, 4 - isoWeekday(day));
  const year = Number(thursday.slice(0, 4));
  const jan1 = `${year}-01-01`;
  const diff = (Date.parse(thursday) - Date.parse(jan1)) / 86400000;
  return { year, week: Math.floor(diff / 7) + 1 };
}

export function currentWeekStart(now: Date = new Date()): string {
  return weekStart(berlinDay(now));
}

/** Späteste Woche, zu der man blättern darf: aktuelle + 2 */
export function maxWeekStart(now: Date = new Date()): string {
  return addDays(currentWeekStart(now), 14);
}

/** Zeitpunkt des nächsten Wochenwechsels (Montag 0:00 Berlin) */
export function nextWeekBoundary(now: Date = new Date()): Date {
  return berlinToDate(addDays(currentWeekStart(now), 7), "00:00");
}

/** Bis hierhin (exklusiv) dürfen Besitzer buchen */
export function bookingHorizon(now: Date = new Date()): Date {
  return berlinToDate(addDays(currentWeekStart(now), 21), "00:00");
}

export function clampWeek(week: string, now: Date = new Date()): string {
  const ws = weekStart(week);
  const max = maxWeekStart(now);
  return ws > max ? max : ws;
}

export function weekDays(week: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(week, i));
}

const WD_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const WD_LONG = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

export const weekdayShort = (day: string) => WD_SHORT[isoWeekday(day) - 1];
export const weekdayLong = (day: string) => WD_LONG[isoWeekday(day) - 1];
export const weekdayName = (iso: number) => WD_LONG[iso - 1];
export const monthName = (m: number) => MONTHS[m - 1];

/** '28.12.' */
export function shortDate(day: string): string {
  const [, m, d] = day.split("-");
  return `${Number(d)}.${Number(m)}.`;
}

/** '28.12.2026' */
export function longDate(day: string): string {
  const [y, m, d] = day.split("-");
  return `${Number(d)}.${Number(m)}.${y}`;
}

/** 'Dienstag, 5. Januar' */
export function dayHeading(day: string): string {
  const [, m, d] = day.split("-").map(Number);
  return `${weekdayLong(day)}, ${d}. ${MONTHS[m - 1]}`;
}

/** 'KW 53 · 28.12.2026 – 3.1.2027' */
export function weekLabel(week: string): { kw: string; range: string } {
  const { week: w } = isoWeek(week);
  const end = addDays(week, 6);
  const sameYear = week.slice(0, 4) === end.slice(0, 4);
  return {
    kw: `KW ${w}`,
    range: `${sameYear ? shortDate(week) : longDate(week)} – ${longDate(end)}`,
  };
}

/** Dauer in Minuten zwischen zwei Zeitpunkten (echte Minuten) */
export function minutesBetween(a: Date | string, b: Date | string): number {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000);
}

export function formatRange(a: string, b: string): string {
  return `${berlinTime(a)}–${berlinTime(b)}`;
}
