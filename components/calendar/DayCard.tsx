"use client";
import { useState } from "react";
import { useProfile } from "../ProfileContext";
import { IconPin, IconRepeat } from "../Icons";
import { freeSegments, freeStarts } from "@/lib/slots";
import { berlinTime, dayHeading, formatRange, shortDate, weekdayShort } from "@/lib/time";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import type { CalBooking, CalendarData, CalWindow } from "@/lib/types";
import type { BookingTarget } from "./BookingSheet";
import type { WindowTarget } from "./WindowSheet";

type Props = {
  day: string;
  today: string;
  data: CalendarData;
  canBook: boolean;
  onBook: (t: BookingTarget) => void;
  onOpenBooking: (b: CalBooking) => void;
  onEditWindow: (w: WindowTarget) => void;
  onChanged: () => void;
};

const BLOCK_LABEL = { urlaub: "Urlaub", krank: "Krank", sonstiges: "Nicht verfügbar" } as const;

export function DayCard({ day, today, data, canBook, onBook, onOpenBooking, onEditWindow, onChanged }: Props) {
  const me = useProfile();
  const windows = data.windows.filter((w) => w.day === day);
  const block = data.blocks.find((b) => b.from_day <= day && b.to_day >= day);
  const isToday = day === today;
  const isPast = day < today;

  return (
    <section
      id={`tag-${day}`}
      aria-label={dayHeading(day)}
      className={`card flex scroll-mt-52 flex-col overflow-hidden ${isToday ? "ring-2 ring-forest" : ""} ${isPast ? "opacity-75" : ""}`}
    >
      <header className={`flex items-baseline justify-between px-4 py-2.5 lg:px-3 ${isToday ? "bg-forest text-forest-ink" : "bg-surface-2"}`}>
        <span className="font-display text-lg lg:text-base">
          <span className="lg:hidden">{dayHeading(day)}</span>
          <span className="hidden lg:inline">
            {weekdayShort(day)} {shortDate(day)}
          </span>
        </span>
        {isToday && <span className="text-xs font-bold uppercase tracking-wider">Heute</span>}
      </header>

      <div className="flex flex-1 flex-col gap-3 p-3 lg:p-2">
        {block && (
          <p className="rounded-xl bg-warn-soft px-3 py-2 text-sm font-semibold text-warn">
            {BLOCK_LABEL[block.kind]} – Manon ist nicht verfügbar
            {me.isAdmin && block.reason ? <span className="block font-normal">{block.reason}</span> : null}
          </p>
        )}
        {!windows.length && !block && <p className="py-1 text-sm text-muted">Keine freie Zeit</p>}
        {windows.map((w) => (
          <WindowBlock
            key={w.id}
            win={w}
            data={data}
            blocked={!!block}
            canBook={canBook}
            onBook={onBook}
            onOpenBooking={onOpenBooking}
            onEdit={() => onEditWindow({ window: w, day })}
            onChanged={onChanged}
          />
        ))}
        {me.isAdmin && !isPast && (
          <button
            className="mt-auto rounded-xl border border-dashed border-line py-2 text-sm font-semibold text-muted hover:border-forest hover:text-forest"
            onClick={() => onEditWindow({ day })}
          >
            + Freie Zeit
          </button>
        )}
      </div>
    </section>
  );
}

function WindowBlock({
  win, data, blocked, canBook, onBook, onOpenBooking, onEdit, onChanged,
}: {
  win: CalWindow;
  data: CalendarData;
  blocked: boolean;
  canBook: boolean;
  onBook: (t: BookingTarget) => void;
  onOpenBooking: (b: CalBooking) => void;
  onEdit: () => void;
  onChanged: () => void;
}) {
  const me = useProfile();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const now = new Date(data.now).getTime();
  const horizon = new Date(data.horizon).getTime();
  const buffer = data.settings.buffer_minutes;

  const ws = new Date(win.starts_at).getTime();
  const we = new Date(win.ends_at).getTime();
  const inWin = data.bookings.filter((b) => {
    const s = new Date(b.starts_at).getTime();
    return s < we && new Date(b.ends_at).getTime() > ws;
  });
  const segs = blocked ? [] : freeSegments(win, data.bookings, buffer);

  // Was ist für diese Person tatsächlich buchbar?
  const bookableFrom = me.isAdmin ? undefined : now;
  const bookableTo = me.isAdmin ? undefined : horizon;
  const anyStart30 =
    !blocked && freeStarts(win, data.bookings, 30, buffer, { notBefore: bookableFrom, notAfter: bookableTo }).length > 0;
  const windowOver = we <= now;
  const tooFar = !me.isAdmin && ws >= horizon;

  const waits = data.waitlist.filter((x) => x.window_id === win.id);
  const myWait = waits.find((x) => x.mine);

  type Item = { at: number; kind: "b"; b: CalBooking } | { at: number; kind: "f"; from: number; to: number };
  const items: Item[] = [
    ...inWin.map((b) => ({ at: new Date(b.starts_at).getTime(), kind: "b" as const, b })),
    ...segs.map((s) => ({ at: s.from, kind: "f" as const, from: s.from, to: s.to })),
  ].sort((a, b) => a.at - b.at);

  async function joinWaitlist() {
    setBusy(true);
    setErr(null);
    const { data: hs } = await supabaseBrowser().from("horses").select("id").eq("owner_id", me.id).eq("active", true).limit(1);
    const horseId = hs?.[0]?.id;
    if (!horseId) {
      setBusy(false);
      return setErr("Du hast noch kein aktives Pferd.");
    }
    const { error } = await supabaseBrowser()
      .from("waitlist")
      .insert({ window_id: win.id, owner_id: me.id, horse_id: horseId, minutes: 60 });
    setBusy(false);
    if (error) setErr(friendlyError(error));
    else onChanged();
  }

  async function leaveWaitlist() {
    if (!myWait) return;
    setBusy(true);
    const { error } = await supabaseBrowser().from("waitlist").delete().eq("id", myWait.id);
    setBusy(false);
    if (error) setErr(friendlyError(error));
    else onChanged();
  }

  return (
    <div className="rounded-xl border border-line bg-paper/60 p-2.5 lg:p-1.5">
      <div className="mb-2 flex items-start justify-between gap-2 lg:flex-col lg:gap-0">
        <div className="min-w-0">
          <p className="whitespace-nowrap font-semibold tabular-nums lg:text-sm">
            {formatRange(win.starts_at, win.ends_at)} <span className="font-normal text-muted lg:hidden">Uhr</span>
          </p>
          {win.location && (
            <p className="flex items-center gap-1 text-sm text-muted lg:items-start lg:text-xs">
              <IconPin className="h-3.5 w-3.5 shrink-0" /> {win.location}
            </p>
          )}
          {win.note && <p className="text-sm text-muted lg:text-xs">{win.note}</p>}
        </div>
        {me.isAdmin && (
          <button onClick={onEdit} className="shrink-0 rounded-lg px-2 py-1 text-sm font-semibold text-forest hover:bg-forest-soft lg:-ml-1 lg:px-1 lg:py-0.5 lg:text-xs" aria-label="Zeitfenster bearbeiten">
            {win.series_id && !win.detached ? <IconRepeat className="mr-1 inline h-3.5 w-3.5" /> : null}
            Ändern
          </button>
        )}
      </div>

      <ul className="space-y-1.5">
        {items.map((it) =>
          it.kind === "b" ? (
            <li key={`b-${it.at}`}>
              <BookingPill b={it.b} onOpen={onOpenBooking} />
            </li>
          ) : (
            <li key={`f-${it.at}`}>
              <FreePill
                from={it.from}
                to={it.to}
                bookable={canBook && !windowOver && !tooFar && it.to > (bookableFrom ?? -Infinity) + 30 * 60000}
                onClick={() => onBook({ window: win, presetStart: Math.max(it.from, bookableFrom ?? it.from) })}
              />
            </li>
          ),
        )}
      </ul>

      {tooFar && !windowOver && <p className="mt-2 text-xs text-muted">Buchbar ab nächstem Montag.</p>}

      {/* Warteliste */}
      {!me.isAdmin && canBook && !windowOver && !blocked && !tooFar && (
        <div className="mt-2">
          {myWait ? (
            <div className={`rounded-lg p-2 text-sm ${anyStart30 ? "bg-free-soft text-free" : "bg-surface-2 text-muted"}`}>
              {anyStart30 ? <strong>Es ist etwas frei geworden – jetzt buchen!</strong> : "Du stehst auf der Warteliste."}
              <button className="ml-2 underline" onClick={leaveWaitlist} disabled={busy}>Austragen</button>
            </div>
          ) : (
            !anyStart30 && (
              <button className="w-full rounded-lg border border-line py-2 text-sm font-semibold text-muted hover:text-forest" onClick={joinWaitlist} disabled={busy}>
                Ausgebucht – auf die Warteliste
              </button>
            )
          )}
        </div>
      )}
      {me.isAdmin && waits.length > 0 && (
        <p className="mt-2 text-xs text-muted">
          Warteliste: {waits.map((x) => `${x.owner_name} (${x.horse_name})`).join(", ")}
        </p>
      )}
      {err && <p className="mt-2 text-sm text-danger">{err}</p>}
    </div>
  );
}

function BookingPill({ b, onOpen }: { b: CalBooking; onOpen: (b: CalBooking) => void }) {
  const time = formatRange(b.starts_at, b.ends_at);
  if (b.masked) {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-surface-2 px-2.5 py-2 text-sm text-muted lg:px-1.5 lg:text-[13px]">
        <span className="h-6 w-1.5 shrink-0 rounded-full bg-line" />
        <span>
          <span className="block whitespace-nowrap font-semibold tabular-nums">{time}</span>
          Belegt
        </span>
      </div>
    );
  }
  const color = b.color ?? "#999999";
  return (
    <button
      onClick={() => onOpen(b)}
      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition hover:brightness-95 lg:gap-1.5 lg:px-1.5 lg:text-[13px]"
      style={{ background: `${color}2e`, boxShadow: b.mine ? `inset 0 0 0 2px ${color}` : undefined }}
    >
      <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
      <span className="min-w-0">
        <span className="block whitespace-nowrap font-semibold tabular-nums">
          {time}
          {b.status === "geritten" && <span className="ml-1.5 text-free" title="Geritten">✓</span>}
        </span>
        <span className="block truncate">
          {b.owner_name}
          <span className="text-muted"> · {b.horse_name}</span>
        </span>
      </span>
    </button>
  );
}

function FreePill({ from, to, bookable, onClick }: { from: number; to: number; bookable: boolean; onClick: () => void }) {
  const label = `${berlinTime(new Date(from))}–${berlinTime(new Date(to))}`;
  if (!bookable) {
    return (
      <div className="rounded-lg border border-dashed border-line px-2.5 py-2 text-sm text-muted lg:px-1.5 lg:text-[13px]">
        <span className="font-semibold tabular-nums">{label}</span> frei
      </div>
    );
  }
  return (
    <button
      onClick={onClick}
      className="w-full rounded-lg border-2 border-dashed border-free bg-free-soft px-2.5 py-2 text-left text-sm text-free transition hover:brightness-95 lg:px-1.5 lg:text-[13px]"
    >
      <span className="block whitespace-nowrap font-semibold tabular-nums">{label}</span>
      <span className="block font-semibold">Frei · Buchen</span>
    </button>
  );
}
