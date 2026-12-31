// Berechnet freie Startzeiten und freie Abschnitte innerhalb eines Fensters.
// Die Datenbank prüft am Ende selbst – das hier ist nur für die Anzeige.

export const DURATIONS = [30, 45, 60, 90] as const;
export const STEP_MIN = 15;
const MS = 60000;

export type Busy = { starts_at: string; ends_at: string; blocked_until: string; id?: string | null };
export type Win = { starts_at: string; ends_at: string };

/** Mögliche Startzeitpunkte (ms) für eine Dauer */
export function freeStarts(
  win: Win,
  busy: Busy[],
  minutes: number,
  bufferMin: number,
  opts: { notBefore?: number; notAfter?: number; ignoreId?: string | null } = {},
): number[] {
  const ws = new Date(win.starts_at).getTime();
  const we = new Date(win.ends_at).getTime();
  const others = busy.filter((b) => !opts.ignoreId || b.id !== opts.ignoreId);
  const out: number[] = [];
  // auf Viertelstunde ausrichten (Berlin hat volle Stunden Versatz zu UTC)
  let t = Math.ceil(ws / (STEP_MIN * MS)) * STEP_MIN * MS;
  for (; t + minutes * MS <= we; t += STEP_MIN * MS) {
    if (opts.notBefore !== undefined && t < opts.notBefore) continue;
    const end = t + minutes * MS;
    if (opts.notAfter !== undefined && end > opts.notAfter) continue;
    const myBlocked = end + bufferMin * MS;
    const clash = others.some((b) => {
      const bs = new Date(b.starts_at).getTime();
      const bb = new Date(b.blocked_until).getTime();
      return t < bb && bs < myBlocked;
    });
    if (!clash) out.push(t);
  }
  return out;
}

/** Freie Abschnitte des Fensters (ohne gebuchte Zeiten samt Puffer) */
export function freeSegments(win: Win, busy: Busy[], bufferMin: number): { from: number; to: number }[] {
  const ws = new Date(win.starts_at).getTime();
  const we = new Date(win.ends_at).getTime();
  const sorted = [...busy]
    .map((b) => ({
      // Puffer auch vor einer Buchung freihalten, damit die Anzeige ehrlich ist
      from: new Date(b.starts_at).getTime() - bufferMin * MS,
      to: new Date(b.blocked_until).getTime(),
    }))
    .sort((a, b) => a.from - b.from);
  const segs: { from: number; to: number }[] = [];
  let cur = ws;
  for (const b of sorted) {
    if (b.from > cur) segs.push({ from: cur, to: Math.min(b.from, we) });
    cur = Math.max(cur, b.to);
    if (cur >= we) break;
  }
  if (cur < we) segs.push({ from: cur, to: we });
  return segs.filter((s) => s.to - s.from >= 30 * MS);
}
