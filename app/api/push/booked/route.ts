import { NextResponse } from "next/server";
import { supabaseServer, supabaseService } from "@/lib/supabase/server";
import { notifyAdmins } from "@/lib/push";
import { berlinDay, dayHeading, formatRange } from "@/lib/time";

export const dynamic = "force-dynamic";

/**
 * Wird nach einer neuen Buchung aufgerufen und benachrichtigt Manon.
 * Geprüft wird auf dem Server: Die Buchung muss gerade eben von der
 * aufrufenden Person angelegt worden sein und wird nur einmal gemeldet.
 */
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });

  const { bookingId } = (await req.json().catch(() => ({}))) as { bookingId?: string };
  if (!bookingId || !/^[0-9a-f-]{36}$/i.test(bookingId)) return NextResponse.json({ error: "Ungültig." }, { status: 400 });

  const sb = supabaseService();
  const { data: me } = await sb.from("profiles").select("role").eq("id", auth.user.id).maybeSingle();
  if (me?.role === "admin") return NextResponse.json({ sent: 0, reason: "eigene Buchung" });

  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { data: claimed } = await sb
    .from("bookings")
    .update({ notified_at: new Date().toISOString() })
    .eq("id", bookingId)
    .eq("created_by", auth.user.id)
    .eq("status", "gebucht")
    .is("notified_at", null)
    .gte("created_at", since)
    .select("starts_at, ends_at, note, horse:horses(name), owner:profiles!bookings_owner_id_fkey(name)")
    .maybeSingle();
  if (!claimed) return NextResponse.json({ sent: 0 });

  const b = claimed as unknown as {
    starts_at: string; ends_at: string; note: string | null;
    horse: { name: string } | null; owner: { name: string } | null;
  };
  const sent = await notifyAdmins({
    title: `Neue Buchung: ${b.owner?.name ?? "Besitzer"} · ${b.horse?.name ?? "Pferd"}`,
    body: `${dayHeading(berlinDay(b.starts_at))}, ${formatRange(b.starts_at, b.ends_at)} Uhr${b.note ? ` – ${b.note}` : ""}`,
    url: "/kalender",
    tag: `buchung-${bookingId}`,
  });
  return NextResponse.json({ sent });
}
