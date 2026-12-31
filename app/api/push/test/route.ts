import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { notifyAdmins } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function POST() {
  const supabase = await supabaseServer();
  const { data } = await supabase.rpc("is_admin");
  if (data !== true) return NextResponse.json({ error: "Nur für Manon." }, { status: 403 });
  const sent = await notifyAdmins({
    title: "Mitteilungen sind aktiv ✓",
    body: "So sieht es aus, wenn jemand einen Termin bucht.",
    url: "/kalender",
    tag: "test",
  });
  return NextResponse.json({ sent });
}
