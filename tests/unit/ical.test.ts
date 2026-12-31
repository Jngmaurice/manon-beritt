import { describe, expect, it } from "vitest";
import { buildIcal } from "@/lib/ical";

describe("iCal-Export", () => {
  it("erzeugt gültige Termine in UTC", () => {
    const ics = buildIcal("Beritt", [
      { uid: "abc", start: "2027-03-30T12:00:00Z", end: "2027-03-30T13:00:00Z", summary: "Luna, Halle; Notiz", location: "Hof am Bach" },
      { uid: "def", start: "2027-01-05T13:00:00Z", end: "2027-01-05T14:30:00Z", summary: "Fritz", cancelled: true },
    ]);
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("DTSTART:20270330T120000Z");
    expect(ics).toContain("DTEND:20270105T143000Z");
    expect(ics).toContain("SUMMARY:Luna\\, Halle\; Notiz");
    expect(ics).toContain("STATUS:CANCELLED");
    expect(ics.trim().endsWith("END:VCALENDAR")).toBe(true);
    for (const line of ics.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
  });
});
