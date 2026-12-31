"use client";
import { useState } from "react";
import { Sheet, ErrorBox, AffectedList, Toggle } from "../ui";
import { addDays, berlinDay, berlinTime, berlinToDate, isoWeekday, weekdayLong } from "@/lib/time";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError, NEEDS_CONFIRM } from "@/lib/errors";
import type { AffectedBooking, CalWindow } from "@/lib/types";

export type WindowTarget = { day: string; window?: CalWindow };

type Pending = { kind: "save" | "delete" | "endSeries"; affected: AffectedBooking[] };

export function WindowSheet({ target, onClose, onDone }: { target: WindowTarget; onClose: () => void; onDone: () => void }) {
  const w = target.window;
  const [day, setDay] = useState(w ? w.day : target.day);
  const [from, setFrom] = useState(w ? berlinTime(w.starts_at) : "14:00");
  const [to, setTo] = useState(w ? berlinTime(w.ends_at) : "18:00");
  const [location, setLocation] = useState(w?.location ?? "");
  const [note, setNote] = useState(w?.note ?? "");
  const [repeat, setRepeat] = useState(false);
  const [until, setUntil] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const sb = supabaseBrowser();
  const inSeries = !!w?.series_id;

  async function run(kind: Pending["kind"], force: boolean) {
    setBusy(true);
    setError(null);
    let res;
    if (kind === "save") {
      if (!w && repeat) {
        res = await sb.rpc("create_series", {
          p_weekday: isoWeekday(day), p_start: from, p_end: to, p_from: day,
          p_until: until || null, p_location: location, p_note: note,
        });
      } else {
        res = await sb.rpc("save_window", {
          p_id: w?.id ?? null, p_day: day, p_start: from, p_end: to,
          p_location: location, p_note: note, p_force: force,
        });
      }
    } else if (kind === "delete") {
      res = await sb.rpc("delete_window", { p_id: w!.id, p_force: force });
    } else {
      res = await sb.rpc("end_series", { p_id: w!.series_id, p_last_day: addDays(w!.day, -1), p_force: force });
    }

    if (res.error?.code === NEEDS_CONFIRM) {
      // Betroffene laden und Bestätigung abfragen
      let aff;
      if (kind === "save") {
        aff = await sb.rpc("window_affected", {
          p_id: w!.id, p_starts: berlinToDate(day, from).toISOString(), p_ends: berlinToDate(day, to).toISOString(),
        });
      } else if (kind === "delete") {
        aff = await sb.rpc("window_affected", { p_id: w!.id });
      } else {
        aff = await sb.rpc("series_affected", { p_id: w!.series_id, p_last_day: addDays(w!.day, -1) });
      }
      setBusy(false);
      if (aff.error) return setError(friendlyError(aff.error));
      return setPending({ kind, affected: aff.data as AffectedBooking[] });
    }
    setBusy(false);
    if (res.error) return setError(friendlyError(res.error));
    onDone();
  }

  const timeOk = from < to;

  return (
    <Sheet open onClose={onClose} title={w ? "Freie Zeit ändern" : "Freie Zeit eintragen"}>
      {pending ? (
        <div className="space-y-4">
          <AffectedList
            items={pending.affected}
            action={pending.kind === "save" ? "werden abgesagt, weil sie nicht mehr in die Zeit passen" : "werden abgesagt"}
          />
          <ErrorBox>{error}</ErrorBox>
          <div className="flex gap-3">
            <button className="btn-secondary flex-1" onClick={() => setPending(null)}>Zurück</button>
            <button className="btn-danger flex-1" disabled={busy} onClick={() => run(pending.kind, true)}>
              {busy ? "…" : "Trotzdem fortfahren"}
            </button>
          </div>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            run("save", false);
          }}
        >
          {inSeries && (
            <p className="rounded-xl bg-surface-2 p-3 text-sm text-muted">
              Dieser Termin gehört zu einer wöchentlichen Serie. Änderungen gelten nur für diesen einen Tag.
            </p>
          )}
          <div>
            <label className="label" htmlFor="day">Datum</label>
            <input id="day" type="date" className="input" required value={day} onChange={(e) => setDay(e.target.value)} />
            {day && <p className="mt-1 text-sm text-muted">{weekdayLong(day)}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="from">Von</label>
              <input id="from" type="time" step={900} className="input" required value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="to">Bis</label>
              <input id="to" type="time" step={900} className="input" required value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </div>
          {!timeOk && <p className="text-sm text-danger">Das Ende muss nach dem Beginn liegen.</p>}
          <div>
            <label className="label" htmlFor="loc">Ort (optional)</label>
            <input id="loc" className="input" placeholder="z. B. Reitanlage Sonnenhof" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="wnote">Notiz (optional)</label>
            <input id="wnote" className="input" placeholder="z. B. Nur Halle, Platz gesperrt" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          {!w && (
            <>
              <Toggle
                label="Jede Woche wiederholen"
                hint={day ? `Jeden ${weekdayLong(day)} ${from}–${to} Uhr` : undefined}
                checked={repeat}
                onChange={setRepeat}
              />
              {repeat && (
                <div>
                  <label className="label" htmlFor="until">Wiederholen bis (leer = ohne Ende)</label>
                  <input id="until" type="date" className="input" min={day} value={until} onChange={(e) => setUntil(e.target.value)} />
                </div>
              )}
            </>
          )}

          <ErrorBox>{error}</ErrorBox>

          <button className="btn-primary w-full" disabled={busy || !timeOk || !day}>
            {busy ? "Wird gespeichert …" : "Speichern"}
          </button>
          {w && (
            <div className="flex flex-col gap-2 border-t border-line pt-4">
              <button type="button" className="btn-secondary text-danger" disabled={busy} onClick={() => run("delete", false)}>
                {inSeries ? "Nur diesen Tag löschen" : "Freie Zeit löschen"}
              </button>
              {inSeries && day >= berlinDay(new Date()) && (
                <button type="button" className="btn-ghost text-danger" disabled={busy} onClick={() => run("endSeries", false)}>
                  Serie ab diesem Tag beenden
                </button>
              )}
            </div>
          )}
        </form>
      )}
    </Sheet>
  );
}
