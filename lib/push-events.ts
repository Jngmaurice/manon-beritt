import "server-only";
import { NextResponse } from "next/server";
import { supabaseServer, supabaseService } from "@/lib/supabase/server";
import { notifyAdmins } from "@/lib/push";
import { berlinDay, dayHeading, formatRange } from "@/lib/time";

type Kind = "booked" | "cancelled" | "changed";

type Row = {
  starts_at: string;
  ends_at: string;
  note: string | null;
  cancel_reason: string | null;
  horse: { name: string } | null;
  owner: { name: string } | null;
};

const SELECT = "starts_at, ends_at, note, cancel_reason, horse:horses(name), owner:profiles!bookings_owner_id_fkey(name)";

/**
 * Prüft auf dem Server, dass die aufrufende Person das Ereignis gerade
 * eben selbst ausgelöst hat, meldet es höchstens einmal und benachrichtigt
 * Manon. Eigene Aktionen von Manon werden nicht gemeldet.
 */
export async function handlePushEvent(req: Request, kind: Kind) {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });

  const { bookingId } = (await req.json().catch(() => ({}))) as { bookingId?: string };
  if (!bookingId || !/^[0-9a-f-]{36}$/i.test(bookingId)) return NextResponse.json({ error: "Ungültig." }, { status: 400 });

  const sb = supabaseService();
  const { data: me } = await sb.from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
  if (me?.role === "admin") return NextResponse.json({ sent: 0, reason: "eigene Aktion" });

  const now = new Date().toISOString();
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  let q;
  if (kind === "booked") {
    q = sb.from("bookings").update({ notified_at: now })
      .eq("created_by", auth.user.id).eq("status", "gebucht").is("notified_at", null).gte("created_at", since);
  } else if (kind === "cancelled") {
    q = sb.from("bookings").update({ cancel_notified_at: now })
      .eq("cancelled_by", auth.user.id).eq("status", "abgesagt").is("cancel_notified_at", null).gte("cancelled_at", since);
  } else {
    // Änderung: höchstens eine Meldung pro Minute und Buchung
    const minuteAgo = new Date(Date.now() - 60_000).toISOString();
    q = sb.from("bookings").update({ change_notified_at: now })
      .eq("owner_id", auth.user.id).eq("status", "gebucht").gte("updated_at", since)
      .or(`change_notified_at.is.null,change_notified_at.lt.${minuteAgo}`);
  }
  const { data } = await q.eq("id", bookingId).select(SELECT).maybeSingle();
  if (!data) return NextResponse.json({ sent: 0 });

  const b = data as unknown as Row;
  const who = `${b.owner?.name ?? "Besitzer"} · ${b.horse?.name ?? "Pferd"}`;
  const when = `${dayHeading(berlinDay(b.starts_at))}, ${formatRange(b.starts_at, b.ends_at)} Uhr`;
  const title =
    kind === "booked" ? `Neue Buchung: ${who}` : kind === "cancelled" ? `Abgesagt: ${who}` : `Termin geändert: ${who}`;
  const extra = kind === "cancelled" ? b.cancel_reason && !/^Vom Besitzer abgesagt$/.test(b.cancel_reason) ? b.cancel_reason : null : b.note;
  const sent = await notifyAdmins({
    title,
    body: kind === "changed" ? `Neu: ${when}${extra ? ` – ${extra}` : ""}` : `${when}${extra ? ` – ${extra}` : ""}`,
    url: "/kalender",
    tag: `${kind}-${bookingId}`,
  });
  return NextResponse.json({ sent });
}
