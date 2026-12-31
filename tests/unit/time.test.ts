import { describe, expect, it } from "vitest";
import {
  addDays, berlinDay, berlinTime, berlinToDate, bookingHorizon, clampWeek, currentWeekStart,
  isoWeek, maxWeekStart, nextWeekBoundary, weekLabel,
} from "@/lib/time";
import { freeSegments, freeStarts } from "@/lib/slots";

describe("Wochenlogik", () => {
  it("31.12.2026 liegt in KW 53, Woche beginnt am 28.12.", () => {
    const now = new Date("2026-12-31T16:00:00Z");
    expect(currentWeekStart(now)).toBe("2026-12-28");
    expect(isoWeek("2026-12-28")).toEqual({ year: 2026, week: 53 });
    expect(isoWeek("2027-01-04")).toEqual({ year: 2027, week: 1 });
    expect(weekLabel("2026-12-28")).toEqual({ kw: "KW 53", range: "28.12.2026 – 3.1.2027" });
  });

  it("springt Montag 0:00 Uhr Berliner Zeit weiter (Winterzeit)", () => {
    expect(currentWeekStart(new Date("2027-01-03T22:59:59Z"))).toBe("2026-12-28");
    expect(currentWeekStart(new Date("2027-01-03T23:00:00Z"))).toBe("2027-01-04");
    expect(nextWeekBoundary(new Date("2026-12-31T12:00:00Z")).toISOString()).toBe("2027-01-03T23:00:00.000Z");
  });

  it("springt Montag 0:00 Uhr Berliner Zeit weiter (Sommerzeit)", () => {
    expect(currentWeekStart(new Date("2027-03-28T21:59:59Z"))).toBe("2027-03-22");
    expect(currentWeekStart(new Date("2027-03-28T22:00:00Z"))).toBe("2027-03-29");
    // Woche mit Umstellung: Grenze liegt bei 22:00 UTC statt 23:00 UTC
    expect(nextWeekBoundary(new Date("2027-03-24T12:00:00Z")).toISOString()).toBe("2027-03-28T22:00:00.000Z");
  });

  it("höchstens 2 Wochen vorblättern, Grenze wandert mit", () => {
    const now = new Date("2026-12-31T12:00:00Z");
    expect(maxWeekStart(now)).toBe("2027-01-11");
    expect(clampWeek("2027-02-01", now)).toBe("2027-01-11");
    expect(clampWeek("2020-01-08", now)).toBe("2020-01-06"); // zurück unbegrenzt
    expect(maxWeekStart(new Date("2027-01-04T00:30:00+01:00"))).toBe("2027-01-18");
    expect(bookingHorizon(now).toISOString()).toBe("2027-01-17T23:00:00.000Z");
  });
});

describe("Sommerzeit-Umrechnung", () => {
  it("rechnet Ortszeit korrekt in UTC um", () => {
    expect(berlinToDate("2027-03-23", "14:00").toISOString()).toBe("2027-03-23T13:00:00.000Z");
    expect(berlinToDate("2027-03-30", "14:00").toISOString()).toBe("2027-03-30T12:00:00.000Z");
    expect(berlinToDate("2026-10-24", "09:00").toISOString()).toBe("2026-10-24T07:00:00.000Z");
    expect(berlinToDate("2026-10-31", "09:00").toISOString()).toBe("2026-10-31T08:00:00.000Z");
    expect(berlinToDate("2027-03-28", "03:00").toISOString()).toBe("2027-03-28T01:00:00.000Z");
  });
  it("zeigt UTC als Berliner Zeit an", () => {
    expect(berlinTime("2027-03-30T12:00:00Z")).toBe("14:00");
    expect(berlinTime("2027-01-05T13:00:00Z")).toBe("14:00");
    expect(berlinDay("2026-12-31T23:30:00Z")).toBe("2027-01-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("Freie Startzeiten", () => {
  const win = { starts_at: "2027-01-05T13:00:00Z", ends_at: "2027-01-05T17:00:00Z" }; // 14–18 Uhr
  const busy = [{ id: "a", starts_at: "2027-01-05T14:00:00Z", ends_at: "2027-01-05T15:00:00Z", blocked_until: "2027-01-05T15:15:00Z" }];

  it("lässt Puffer vor und nach Buchungen frei", () => {
    const starts = freeStarts(win, busy, 60, 15).map((t) => berlinTime(new Date(t)));
    // 14:00 endet 15:00 + 15 Puffer -> kollidiert mit 15:00; erst 16:15 ist wieder frei
    expect(starts).toEqual(["16:15", "16:30", "16:45", "17:00"]);
  });
  it("zeigt bei 30 Minuten den Platz vor der Buchung", () => {
    const starts = freeStarts(win, busy, 30, 15).map((t) => berlinTime(new Date(t)));
    expect(starts.slice(0, 2)).toEqual(["14:00", "14:15"]);
  });
  it("eigene Buchung beim Ändern ignorieren", () => {
    const starts = freeStarts(win, busy, 60, 15, { ignoreId: "a" });
    expect(starts.length).toBe(13);
  });
  it("freie Abschnitte", () => {
    const segs = freeSegments(win, busy, 15).map((s) => [berlinTime(new Date(s.from)), berlinTime(new Date(s.to))]);
    expect(segs).toEqual([["14:00", "14:45"], ["16:15", "18:00"]]);
  });
});
