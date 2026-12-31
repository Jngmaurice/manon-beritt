// Gemeinsame Logik zum Anlegen der Beispieldaten.
// adapter.insert(table, row) -> eingefügte Zeile (mit id)
// adapter.update(table, match, values)
import { addDays, berlinToDate, currentWeekStart } from "../lib/time.ts";
import { BLOCKS, BOOKINGS, HORSES, SERIES, SINGLE_WINDOWS } from "./demo-data.mjs";

export async function seedDemo(adapter, { ownerIds, adminId }) {
  const week0 = currentWeekStart();
  const now = Date.now();
  await adapter.update("settings", { id: 1 }, { buffer_minutes: 15, cancel_hours: 24 });

  const horseIds = {};
  for (const h of HORSES) {
    const row = await adapter.insert("horses", { owner_id: ownerIds[h.owner], name: h.name, stable: h.stable, notes: h.notes });
    horseIds[h.key] = row.id;
  }

  // Serien ab letzter Woche + konkrete Fenster für 4 Wochen
  const windows = []; // { id, day, starts, ends }
  for (const s of SERIES) {
    const row = await adapter.insert("availability_series", {
      weekday: s.weekday, start_time: s.start, end_time: s.end,
      valid_from: addDays(week0, -7), location: s.location, note: s.note ?? null,
    });
    for (let w = -1; w <= 3; w++) {
      const day = addDays(week0, w * 7 + s.weekday - 1);
      const starts = berlinToDate(day, s.start).toISOString();
      const ends = berlinToDate(day, s.end).toISOString();
      const win = await adapter.insert("availability_windows", {
        series_id: row.id, day, starts_at: starts, ends_at: ends, location: s.location, note: s.note ?? null,
      });
      windows.push({ id: win.id, day, starts, ends });
    }
  }
  for (const s of SINGLE_WINDOWS) {
    const day = addDays(week0, s.offset);
    const starts = berlinToDate(day, s.start).toISOString();
    const ends = berlinToDate(day, s.end).toISOString();
    const win = await adapter.insert("availability_windows", { day, starts_at: starts, ends_at: ends, location: s.location });
    windows.push({ id: win.id, day, starts, ends });
  }

  const horseOwner = Object.fromEntries(HORSES.map((h) => [h.key, h.owner]));
  for (const b of BOOKINGS) {
    const day = addDays(week0, b.week * 7 + b.weekday - 1);
    const start = berlinToDate(day, b.start);
    const end = new Date(start.getTime() + b.minutes * 60000);
    const win = windows.find((w) => w.day === day && w.starts <= start.toISOString() && w.ends >= end.toISOString());
    const past = end.getTime() < now;
    const status = b.status === "auto" ? (past ? "geritten" : "gebucht") : b.status;
    if (status === "gebucht" && past) continue;
    await adapter.insert("bookings", {
      window_id: win?.id ?? null,
      horse_id: horseIds[b.horse],
      owner_id: ownerIds[horseOwner[b.horse]],
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      blocked_until: new Date(end.getTime() + 15 * 60000).toISOString(),
      status,
      note: b.note ?? null,
      ride_note: status === "geritten" ? (b.ride_note ?? null) : null,
      created_by: adminId,
    });
  }

  for (const bl of BLOCKS) {
    const day = addDays(week0, bl.week * 7 + bl.weekday - 1);
    await adapter.insert("blocked_periods", { from_day: day, to_day: day, kind: bl.kind, reason: bl.reason });
  }
}
