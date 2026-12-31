"use client";
import { useState } from "react";
import { Sheet, ErrorBox, InfoBox } from "../ui";
import { useProfile } from "../ProfileContext";
import type { HorseWithOwner } from "../useHorses";
import { berlinDay, dayHeading, formatRange } from "@/lib/time";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { notifyManon } from "@/lib/notify-client";
import type { CalBooking, CalendarData } from "@/lib/types";

export function BookingDetail({
  booking: b, data, horses, onClose, onEdit, onDone,
}: {
  booking: CalBooking;
  data: CalendarData;
  horses: HorseWithOwner[];
  onClose: () => void;
  onEdit: (b: CalBooking) => void;
  onDone: () => void;
}) {
  const me = useProfile();
  const horse = horses.find((h) => h.id === b.horse_id);
  const now = new Date(data.now).getTime();
  const start = new Date(b.starts_at).getTime();
  const deadline = start - data.settings.cancel_hours * 3600_000;
  const own = b.mine;
  const active = b.status === "gebucht";
  const beforeDeadline = now <= deadline;

  const canEdit = active && (me.isAdmin || (own && me.can_book && beforeDeadline));
  const canCancel = active && (me.isAdmin || (own && me.can_cancel && beforeDeadline));

  const [confirm, setConfirm] = useState(false);
  const [reason, setReason] = useState("");
  const [rideNote, setRideNote] = useState(b.ride_note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setBusy(true);
    setError(null);
    const { error } = await supabaseBrowser().rpc("cancel_booking", { p_id: b.id, p_reason: reason });
    setBusy(false);
    if (error) return setError(friendlyError(error));
    if (!me.isAdmin) notifyManon("cancelled", b.id);
    onDone();
  }

  async function ridden(value: boolean) {
    setBusy(true);
    setError(null);
    const { error } = await supabaseBrowser().rpc("mark_ridden", { p_id: b.id, p_ridden: value, p_ride_note: rideNote });
    setBusy(false);
    if (error) setError(friendlyError(error));
    else onDone();
  }

  const deadlineText = new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin", weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(new Date(deadline));

  return (
    <Sheet open onClose={onClose} title={`${b.horse_name} · ${b.owner_name}`}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl p-3" style={{ background: `${b.color}2e` }}>
          <span className="h-12 w-2 rounded-full" style={{ background: b.color }} />
          <div>
            <p className="font-semibold">{dayHeading(berlinDay(b.starts_at))}</p>
            <p className="tabular-nums">{formatRange(b.starts_at, b.ends_at)} Uhr</p>
          </div>
          <span className={`chip ml-auto ${b.status === "geritten" ? "bg-free-soft text-free" : "bg-surface text-muted"}`}>
            {b.status === "geritten" ? "Geritten ✓" : "Gebucht"}
          </span>
        </div>

        {b.note && (
          <div>
            <p className="label">Notiz zur Buchung</p>
            <p className="whitespace-pre-wrap">{b.note}</p>
          </div>
        )}
        {me.isAdmin && horse && (horse.stable || horse.notes) && (
          <div className="rounded-xl bg-sand-soft p-3 text-sm">
            {horse.stable && <p><strong>Stall:</strong> {horse.stable}</p>}
            {horse.notes && <p className="whitespace-pre-wrap"><strong>Beim Reiten beachten:</strong> {horse.notes}</p>}
          </div>
        )}
        {!me.isAdmin && b.ride_note && (
          <div className="rounded-xl bg-free-soft p-3">
            <p className="label text-free">Manons Notiz nach dem Ritt</p>
            <p className="whitespace-pre-wrap">{b.ride_note}</p>
          </div>
        )}

        {me.isAdmin && (b.status === "geritten" || start <= now + 12 * 3600_000) && (
          <div className="space-y-2 rounded-xl border border-line p-3">
            <label className="label" htmlFor="ride">Notiz nach dem Ritt (sieht der Besitzer)</label>
            <textarea
              id="ride"
              className="input min-h-20 py-3"
              placeholder="z. B. Gut gelaufen, viel Schritt und Trab, rechte Hand etwas steif"
              value={rideNote}
              onChange={(e) => setRideNote(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary flex-1" disabled={busy} onClick={() => ridden(true)}>
                {b.status === "geritten" ? "Notiz speichern" : "Als geritten markieren"}
              </button>
              {b.status === "geritten" && (
                <button className="btn-secondary" disabled={busy} onClick={() => ridden(false)}>Doch nicht geritten</button>
              )}
            </div>
          </div>
        )}

        {own && active && !me.isAdmin && !beforeDeadline && (
          <InfoBox tone="warn">
            Die Frist für Änderungen und Absagen ({data.settings.cancel_hours} Stunden vorher) ist abgelaufen. Bitte melde dich direkt bei Manon.
          </InfoBox>
        )}
        {own && active && !me.isAdmin && beforeDeadline && (canCancel || canEdit) && (
          <p className="text-sm text-muted">Ändern oder absagen bis {deadlineText} Uhr möglich.</p>
        )}
        {own && active && !me.isAdmin && !me.can_cancel && beforeDeadline && (
          <p className="text-sm text-muted">Absagen kann nur Manon – bitte melde dich bei ihr.</p>
        )}

        <ErrorBox>{error}</ErrorBox>

        {confirm ? (
          <div className="space-y-3 rounded-xl border border-danger/40 bg-danger-soft p-3">
            <p className="font-semibold text-danger">Termin wirklich absagen?</p>
            <input className="input" placeholder="Grund (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
            <div className="flex gap-2">
              <button className="btn-secondary flex-1" onClick={() => setConfirm(false)}>Nein, behalten</button>
              <button className="btn-danger flex-1" onClick={cancel} disabled={busy}>{busy ? "…" : "Ja, absagen"}</button>
            </div>
          </div>
        ) : (
          (canEdit || canCancel) && (
            <div className="flex gap-3">
              {canEdit && (
                <button className="btn-secondary flex-1" onClick={() => onEdit(b)}>
                  {me.isAdmin ? "Verschieben" : "Ändern"}
                </button>
              )}
              {canCancel && (
                <button className="btn-secondary flex-1 text-danger" onClick={() => setConfirm(true)}>Absagen</button>
              )}
            </div>
          )
        )}
      </div>
    </Sheet>
  );
}
