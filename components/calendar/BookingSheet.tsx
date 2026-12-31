"use client";
import { useMemo, useState } from "react";
import { Sheet, ErrorBox, InfoBox } from "../ui";
import { useProfile } from "../ProfileContext";
import type { HorseWithOwner } from "../useHorses";
import { DURATIONS, freeStarts } from "@/lib/slots";
import { berlinDay, berlinTime, dayHeading, formatRange } from "@/lib/time";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import type { CalBooking, CalendarData, CalWindow } from "@/lib/types";

export type BookingTarget = { window: CalWindow; presetStart?: number; booking?: CalBooking };

export function BookingSheet({
  target, data, horses, onClose, onDone,
}: {
  target: BookingTarget;
  data: CalendarData;
  horses: HorseWithOwner[];
  onClose: () => void;
  onDone: () => void;
}) {
  const me = useProfile();
  const editing = target.booking;
  const myHorses = me.isAdmin ? horses : horses.filter((h) => h.owner_id === me.id);

  const now = new Date(data.now).getTime();
  const horizon = new Date(data.horizon).getTime();
  // Fenster, in die verschoben werden kann (nur Zukunft, bei Besitzern bis zur Grenze)
  const windowChoices = data.windows.filter((w) => {
    const end = new Date(w.ends_at).getTime();
    const start = new Date(w.starts_at).getTime();
    if (data.blocks.some((b) => b.from_day <= w.day && b.to_day >= w.day)) return false;
    return me.isAdmin || (end > now && start < horizon);
  });

  const [windowId, setWindowId] = useState(target.window.id);
  const win = data.windows.find((w) => w.id === windowId) ?? target.window;
  const [horseId, setHorseId] = useState(editing?.horse_id ?? myHorses[0]?.id ?? "");
  const [minutes, setMinutes] = useState<number>(
    editing ? Math.round((new Date(editing.ends_at).getTime() - new Date(editing.starts_at).getTime()) / 60000) : 60,
  );
  const [note, setNote] = useState(editing?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const starts = useMemo(
    () =>
      freeStarts(win, data.bookings, minutes, data.settings.buffer_minutes, {
        notBefore: me.isAdmin ? undefined : now,
        notAfter: me.isAdmin ? undefined : horizon,
        ignoreId: editing?.id,
      }),
    [win, data, minutes, me.isAdmin, now, horizon, editing?.id],
  );

  const wanted = editing && windowId === editing.window_id ? new Date(editing.starts_at).getTime() : target.presetStart;
  const [start, setStart] = useState<number | null>(null);
  const effectiveStart =
    start !== null && starts.includes(start) ? start : (starts.find((t) => wanted === undefined || t >= wanted) ?? starts[0] ?? null);

  // Welche Dauern passen überhaupt noch?
  const possible = (m: number) =>
    freeStarts(win, data.bookings, m, data.settings.buffer_minutes, {
      notBefore: me.isAdmin ? undefined : now,
      notAfter: me.isAdmin ? undefined : horizon,
      ignoreId: editing?.id,
    }).length > 0;

  async function submit() {
    if (effectiveStart === null || !horseId) return;
    setBusy(true);
    setError(null);
    const sb = supabaseBrowser();
    const startsAt = new Date(effectiveStart).toISOString();
    const res = editing
      ? await sb.rpc("update_booking", { p_id: editing.id, p_starts_at: startsAt, p_minutes: minutes, p_horse_id: horseId, p_note: note })
      : await sb.rpc("book", { p_horse_id: horseId, p_starts_at: startsAt, p_minutes: minutes, p_note: note });
    setBusy(false);
    if (res.error) return setError(friendlyError(res.error));
    if (!editing && !me.isAdmin && typeof res.data === "string") {
      // Manon benachrichtigen (läuft im Hintergrund, Fehler stören die Buchung nicht)
      fetch("/api/push/booked", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: res.data }),
        keepalive: true,
      }).catch(() => {});
    }
    onDone();
  }

  const groups = useMemo(() => {
    const m = new Map<string, HorseWithOwner[]>();
    for (const h of myHorses) {
      const k = h.owner?.name ?? "";
      m.set(k, [...(m.get(k) ?? []), h]);
    }
    return [...m.entries()];
  }, [myHorses]);

  return (
    <Sheet open onClose={onClose} title={editing ? "Termin ändern" : "Termin buchen"}>
      <div className="space-y-5">
        {editing && windowChoices.length > 1 ? (
          <div>
            <label className="label" htmlFor="win">Tag und freie Zeit</label>
            <select id="win" className="input" value={windowId} onChange={(e) => { setWindowId(e.target.value); setStart(null); }}>
              {windowChoices.map((w) => (
                <option key={w.id} value={w.id}>
                  {dayHeading(w.day)}, {formatRange(w.starts_at, w.ends_at)} Uhr
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="rounded-xl bg-surface-2 p-3">
            <p className="font-semibold">{dayHeading(berlinDay(win.starts_at))}</p>
            <p className="text-sm text-muted">
              Manon hat Zeit von {formatRange(win.starts_at, win.ends_at)} Uhr{win.location ? ` · ${win.location}` : ""}
            </p>
          </div>
        )}

        <div>
          <label className="label" htmlFor="horse">Pferd</label>
          {myHorses.length === 1 && !me.isAdmin ? (
            <p className="input flex items-center">{myHorses[0].name}</p>
          ) : (
            <select id="horse" className="input" value={horseId} onChange={(e) => setHorseId(e.target.value)}>
              {groups.map(([owner, hs]) =>
                me.isAdmin ? (
                  <optgroup key={owner} label={owner}>
                    {hs.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                  </optgroup>
                ) : (
                  hs.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)
                ),
              )}
            </select>
          )}
        </div>

        <div>
          <span className="label">Dauer</span>
          <div className="grid grid-cols-4 gap-2">
            {DURATIONS.map((m) => {
              const ok = possible(m);
              return (
                <button
                  key={m}
                  type="button"
                  disabled={!ok}
                  onClick={() => { setMinutes(m); setStart(null); }}
                  className={`min-h-12 rounded-xl border font-semibold transition disabled:opacity-40 ${
                    minutes === m ? "border-forest bg-forest text-forest-ink" : "border-line bg-surface hover:bg-surface-2"
                  }`}
                  aria-pressed={minutes === m}
                >
                  {m} Min
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="label">Startzeit</span>
          {starts.length ? (
            <div className="grid max-h-56 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-5">
              {starts.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setStart(t)}
                  className={`min-h-11 rounded-xl border font-semibold tabular-nums transition ${
                    effectiveStart === t ? "border-forest bg-forest text-forest-ink" : "border-line bg-surface hover:bg-surface-2"
                  }`}
                  aria-pressed={effectiveStart === t}
                >
                  {berlinTime(new Date(t))}
                </button>
              ))}
            </div>
          ) : (
            <InfoBox tone="warn">Für {minutes} Minuten ist in dieser Zeit leider nichts mehr frei. Wähle eine kürzere Dauer.</InfoBox>
          )}
          {data.settings.buffer_minutes > 0 && (
            <p className="mt-2 text-xs text-muted">Zwischen zwei Terminen bleiben {data.settings.buffer_minutes} Minuten Puffer.</p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="note">Notiz für Manon (optional)</label>
          <textarea
            id="note"
            className="input min-h-20 py-3"
            placeholder="z. B. Bitte nur Schritt – Hufschmied war da"
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <ErrorBox>{error}</ErrorBox>

        {effectiveStart !== null && (
          <p className="text-center text-sm text-muted">
            {berlinTime(new Date(effectiveStart))}–{berlinTime(new Date(effectiveStart + minutes * 60000))} Uhr
          </p>
        )}
        <div className="flex gap-3">
          <button className="btn-secondary flex-1" onClick={onClose}>Abbrechen</button>
          <button className="btn-primary flex-[2]" onClick={submit} disabled={busy || effectiveStart === null || !horseId}>
            {busy ? "Wird gespeichert …" : editing ? "Änderung speichern" : "Verbindlich buchen"}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
