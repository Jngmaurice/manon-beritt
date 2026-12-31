import { supabaseService } from "@/lib/supabase/server";
import { buildIcal, type IcalEvent } from "@/lib/ical";

export const dynamic = "force-dynamic";

type Row = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  note: string | null;
  ride_note: string | null;
  updated_at: string;
  horse: { name: string } | null;
  owner: { name: string } | null;
  window: { location: string | null } | null;
};

// Abo-Link für den Handykalender. Der geheime Token im Link ersetzt das Login.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const clean = token.replace(/\.ics$/, "");
  if (!/^[0-9a-f-]{36}$/i.test(clean)) return new Response("Nicht gefunden", { status: 404 });

  const sb = supabaseService();
  const { data: prof } = await sb.from("profiles").select("id, role, name, active").eq("ical_token", clean).maybeSingle();
  if (!prof || !prof.active) return new Response("Nicht gefunden", { status: 404 });

  const since = new Date(Date.now() - 60 * 86400_000).toISOString();
  let q = sb
    .from("bookings")
    .select("id, starts_at, ends_at, status, note, ride_note, updated_at, horse:horses(name), owner:profiles!bookings_owner_id_fkey(name), window:availability_windows(location)")
    .gte("starts_at", since)
    .order("starts_at");
  if (prof.role !== "admin") q = q.eq("owner_id", prof.id);
  const { data, error } = await q;
  if (error) return new Response("Fehler", { status: 500 });

  const isAdmin = prof.role === "admin";
  const events: IcalEvent[] = (data as unknown as Row[]).map((b) => ({
    uid: b.id,
    start: b.starts_at,
    end: b.ends_at,
    summary: isAdmin
      ? `🐴 ${b.horse?.name} (${b.owner?.name})`
      : `🐴 ${b.horse?.name} – Manon reitet`,
    description: [b.note && `Notiz: ${b.note}`, b.ride_note && `Nach dem Ritt: ${b.ride_note}`].filter(Boolean).join("\n") || null,
    location: b.window?.location,
    cancelled: b.status === "abgesagt",
    updated: b.updated_at,
  }));

  return new Response(buildIcal(isAdmin ? "Beritt – alle Termine" : "Beritt – meine Termine", events), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="beritt.ics"',
      "Cache-Control": "no-store",
    },
  });
}
