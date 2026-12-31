"use client";
import { useCallback, useEffect, useState } from "react";
import { Empty, ErrorBox, Loading, PageTitle, Sheet, AffectedList } from "@/components/ui";
import { IconPlus, IconRepeat } from "@/components/Icons";
import { WindowSheet, type WindowTarget } from "@/components/calendar/WindowSheet";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError, NEEDS_CONFIRM } from "@/lib/errors";
import { addDays, berlinDay, dayHeading, formatRange, longDate, weekdayName } from "@/lib/time";
import type { AffectedBooking, CalWindow, Series } from "@/lib/types";

export default function ZeitenPage() {
  const [series, setSeries] = useState<Series[] | null>(null);
  const [windows, setWindows] = useState<CalWindow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [edit, setEdit] = useState<WindowTarget | null>(null);
  const [ending, setEnding] = useState<Series | null>(null);
  const today = berlinDay(new Date());

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    // Kalender einmal abrufen, damit Serien-Termine erzeugt sind
    await sb.rpc("get_calendar", { p_from: today, p_to: addDays(today, 27) });
    const [s, w] = await Promise.all([
      sb.from("availability_series").select("*").order("weekday").order("start_time"),
      sb.from("availability_windows").select("*").eq("deleted", false).gte("day", today).lte("day", addDays(today, 27)).order("starts_at"),
    ]);
    if (s.error || w.error) return setError(friendlyError(s.error ?? w.error));
    setSeries(s.data as Series[]);
    setWindows(w.data as CalWindow[]);
  }, [today]);

  useEffect(() => {
    load();
  }, [load]);

  const activeSeries = (series ?? []).filter((s) => !s.valid_until || s.valid_until >= today);

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Freie Zeiten" sub="Wann hast du Zeit zum Reiten?">
        <button className="btn-primary" onClick={() => setEdit({ day: today })}>
          <IconPlus className="h-5 w-5" /> Eintragen
        </button>
      </PageTitle>
      <ErrorBox>{error}</ErrorBox>
      {!series && !error && <Loading />}

      {series && (
        <>
          <h2 className="mb-2 mt-2 flex items-center gap-2 font-display text-xl">
            <IconRepeat className="h-5 w-5" /> Jede Woche
          </h2>
          {!activeSeries.length ? (
            <p className="mb-6 text-muted">Keine wiederkehrenden Zeiten. Beim Eintragen kannst du „Jede Woche wiederholen“ wählen.</p>
          ) : (
            <ul className="mb-8 space-y-2">
              {activeSeries.map((s) => (
                <li key={s.id} className="card flex items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold">
                      {weekdayName(s.weekday)}, {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)} Uhr
                    </p>
                    <p className="text-sm text-muted">
                      ab {longDate(s.valid_from)}
                      {s.valid_until ? ` bis ${longDate(s.valid_until)}` : ", ohne Ende"}
                      {s.location ? ` · ${s.location}` : ""}
                    </p>
                  </div>
                  <button className="btn-secondary min-h-10 px-3 text-danger" onClick={() => setEnding(s)}>Beenden</button>
                </li>
              ))}
            </ul>
          )}

          <h2 className="mb-2 font-display text-xl">Die nächsten 4 Wochen</h2>
          {!windows?.length ? (
            <Empty title="Keine freien Zeiten eingetragen">Trage ein, wann du Zeit hast – die Besitzer können sich dann eintragen.</Empty>
          ) : (
            <ul className="space-y-2">
              {windows.map((w) => (
                <li key={w.id}>
                  <button className="card flex w-full items-center justify-between gap-3 p-4 text-left hover:border-forest" onClick={() => setEdit({ day: w.day, window: w })}>
                    <span>
                      <span className="block font-semibold">{dayHeading(w.day)}</span>
                      <span className="text-muted">
                        {formatRange(w.starts_at, w.ends_at)} Uhr{w.location ? ` · ${w.location}` : ""}
                      </span>
                    </span>
                    {w.series_id && !w.detached ? (
                      <IconRepeat className="h-5 w-5 shrink-0 text-muted" />
                    ) : w.detached ? (
                      <span className="chip bg-sand-soft text-sand">einzeln geändert</span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {edit && (
        <WindowSheet
          target={edit}
          onClose={() => setEdit(null)}
          onDone={() => {
            setEdit(null);
            load();
          }}
        />
      )}
      {ending && (
        <EndSeriesSheet
          series={ending}
          onClose={() => setEnding(null)}
          onDone={() => {
            setEnding(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function EndSeriesSheet({ series, onClose, onDone }: { series: Series; onClose: () => void; onDone: () => void }) {
  const today = berlinDay(new Date());
  const [lastDay, setLastDay] = useState(addDays(today, -1) < series.valid_from ? series.valid_from : today);
  const [affected, setAffected] = useState<AffectedBooking[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(force: boolean) {
    setBusy(true);
    setError(null);
    const sb = supabaseBrowser();
    // Vor dem Start beendet = Serie ganz entfernen
    const p_last_day = lastDay < series.valid_from ? null : lastDay;
    const res = await sb.rpc("end_series", { p_id: series.id, p_last_day, p_force: force });
    if (res.error?.code === NEEDS_CONFIRM) {
      const a = await sb.rpc("series_affected", { p_id: series.id, p_last_day: p_last_day ?? addDays(today, -1) });
      setBusy(false);
      if (a.error) return setError(friendlyError(a.error));
      return setAffected(a.data as AffectedBooking[]);
    }
    setBusy(false);
    if (res.error) return setError(friendlyError(res.error));
    onDone();
  }

  return (
    <Sheet open onClose={onClose} title="Wiederkehrende Zeit beenden">
      <div className="space-y-4">
        <p>
          {weekdayName(series.weekday)}, {series.start_time.slice(0, 5)}–{series.end_time.slice(0, 5)} Uhr
        </p>
        {affected ? (
          <>
            <AffectedList items={affected} action="werden abgesagt" />
            <ErrorBox>{error}</ErrorBox>
            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setAffected(null)}>Zurück</button>
              <button className="btn-danger flex-1" disabled={busy} onClick={() => run(true)}>Trotzdem beenden</button>
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="label" htmlFor="last">Letzter Tag</label>
              <input id="last" type="date" className="input" min={series.valid_from} value={lastDay} onChange={(e) => setLastDay(e.target.value)} />
              <p className="mt-1 text-sm text-muted">Danach gibt es diese Zeit nicht mehr. Bereits vergangene Termine bleiben erhalten.</p>
            </div>
            <ErrorBox>{error}</ErrorBox>
            <button className="btn-danger w-full" disabled={busy || !lastDay} onClick={() => run(false)}>
              {busy ? "…" : "Beenden"}
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}
