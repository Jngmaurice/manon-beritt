"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useCalendar } from "./useCalendar";
import { useProfile } from "../ProfileContext";
import { useHorses } from "../useHorses";
import { ErrorBox, Loading } from "../ui";
import { IconLeft, IconPlus, IconRight } from "../Icons";
import { BookingSheet, type BookingTarget } from "./BookingSheet";
import { BookingDetail } from "./BookingDetail";
import { WindowSheet, type WindowTarget } from "./WindowSheet";
import { DayCard } from "./DayCard";
import { addDays, berlinDay, maxWeekStart, weekDays, weekLabel } from "@/lib/time";
import type { CalBooking } from "@/lib/types";

export function CalendarView() {
  const me = useProfile();
  const { week, setWeek, currentWeek, data, loading, error, reload } = useCalendar();
  const { horses, loading: horsesLoading } = useHorses();
  const [booking, setBooking] = useState<BookingTarget | null>(null);
  const [detail, setDetail] = useState<CalBooking | null>(null);
  const [windowEdit, setWindowEdit] = useState<WindowTarget | null>(null);

  const maxWeek = maxWeekStart();
  const canForward = week < maxWeek;
  const isPastWeek = week < currentWeek;
  const label = weekLabel(week);
  const days = weekDays(week);
  const today = berlinDay(new Date());

  // Auf dem Handy beim ersten Laden direkt zu "heute" springen
  const scrolled = useRef(false);
  useEffect(() => {
    if (!data || scrolled.current || week !== currentWeek) return;
    scrolled.current = true;
    if (window.innerWidth < 1024) document.getElementById(`tag-${today}`)?.scrollIntoView({ block: "start" });
  }, [data, week, currentWeek, today]);

  const activeHorses = useMemo(() => horses.filter((h) => h.active && h.owner?.active !== false), [horses]);
  const canBook = (me.isAdmin || me.can_book) && activeHorses.length > 0;

  return (
    <div>
      {/* Kopf: Kalenderwoche + Blättern */}
      <div className="sticky top-16 z-20 -mx-4 mb-4 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <button
            className="btn-secondary h-12 w-12 px-0"
            onClick={() => setWeek(addDays(week, -7))}
            aria-label="Vorherige Woche"
          >
            <IconLeft />
          </button>
          <div className="min-w-0 text-center">
            <p className="font-display text-xl leading-tight sm:text-2xl">{label.kw}</p>
            <p className="truncate text-sm text-muted">{label.range}</p>
          </div>
          <button
            className="btn-secondary h-12 w-12 px-0"
            onClick={() => canForward && setWeek(addDays(week, 7))}
            disabled={!canForward}
            aria-label="Nächste Woche"
            title={canForward ? undefined : "Weiter als 2 Wochen im Voraus wird noch nicht geplant"}
          >
            <IconRight />
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {week !== currentWeek && (
            <button className="btn-ghost min-h-9 px-3 text-sm" onClick={() => setWeek(currentWeek)}>
              Heute
            </button>
          )}
          {week === currentWeek && <span className="chip bg-forest-soft text-forest">Diese Woche</span>}
          {isPastWeek && <span className="chip bg-surface-2 text-muted">Vergangen – nur ansehen</span>}
          {me.isAdmin && (
            <button
              className="btn-ghost min-h-9 px-3 text-sm"
              onClick={() => setWindowEdit({ day: week < today ? today : week })}
            >
              <IconPlus className="h-4 w-4" /> Freie Zeit eintragen
            </button>
          )}
        </div>
      </div>

      <Legend />

      {!horsesLoading && !isPastWeek && (!activeHorses.length || (!me.isAdmin && !me.can_book)) && (
        <div className="mb-4 rounded-2xl border border-sand bg-sand-soft p-4">
          {me.isAdmin ? (
            <>
              <p className="font-semibold">Noch kein Pferd angelegt – deshalb kann niemand buchen.</p>
              <p className="mt-1 text-sm text-muted">Lege unter „Pferde“ für jeden Besitzer sein Pferd an. Danach lassen sich die freien Zeiten antippen und buchen.</p>
              <Link href="/pferde" className="btn-primary mt-3 min-h-10">Pferd anlegen</Link>
            </>
          ) : !me.can_book ? (
            <p className="font-semibold">Du kannst den Kalender nur ansehen. Zum Buchen wende dich bitte an Manon.</p>
          ) : (
            <>
              <p className="font-semibold">Dein Konto hat noch kein Pferd – deshalb kannst du noch nicht buchen.</p>
              <p className="mt-1 text-sm text-muted">Bitte Manon, dein Pferd in der App einzutragen. Danach kannst du die grünen freien Zeiten antippen und buchen.</p>
            </>
          )}
        </div>
      )}

      {error && (
        <div className="mb-4 space-y-2">
          <ErrorBox>Der Kalender konnte nicht geladen werden: {error}</ErrorBox>
          <button className="btn-secondary" onClick={reload}>Erneut laden</button>
        </div>
      )}

      {loading && !data ? (
        <Loading label="Kalender wird geladen …" />
      ) : data ? (
        <>
          {!data.windows.length && (
            <p className="mb-4 rounded-xl bg-surface-2 p-3 text-center text-muted">
              {me.isAdmin
                ? "Für diese Woche hast du noch keine freien Zeiten eingetragen."
                : "Für diese Woche hat Manon noch keine freien Zeiten eingetragen."}
            </p>
          )}
          <div className={`grid gap-3 lg:grid-cols-7 lg:gap-2 ${loading ? "opacity-60" : ""}`}>
            {days.map((day) => (
              <DayCard
                key={day}
                day={day}
                today={today}
                data={data}
                canBook={canBook}
                onBook={(t) => setBooking(t)}
                onOpenBooking={(b) => setDetail(b)}
                onEditWindow={(w) => setWindowEdit(w)}
                onChanged={reload}
              />
            ))}
          </div>
        </>
      ) : null}

      {data && booking && (
        <BookingSheet
          target={booking}
          data={data}
          horses={activeHorses}
          onClose={() => setBooking(null)}
          onDone={() => {
            setBooking(null);
            reload();
          }}
        />
      )}
      {data && detail && (
        <BookingDetail
          booking={detail}
          data={data}
          horses={horses}
          onClose={() => setDetail(null)}
          onEdit={(b) => {
            setDetail(null);
            const win = data.windows.find((w) => w.id === b.window_id) ?? null;
            if (win) setBooking({ window: win, booking: b });
          }}
          onDone={() => {
            setDetail(null);
            reload();
          }}
        />
      )}
      {windowEdit && (
        <WindowSheet
          target={windowEdit}
          onClose={() => setWindowEdit(null)}
          onDone={() => {
            setWindowEdit(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

function Legend() {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3.5 w-3.5 rounded border-2 border-dashed border-free bg-free-soft" /> Frei – antippen zum Buchen
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3.5 w-3.5 rounded bg-sand" /> Gebucht (Farbe des Besitzers)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3.5 w-3.5 rounded bg-line" /> Belegt
      </span>
    </div>
  );
}
