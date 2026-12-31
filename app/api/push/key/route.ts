import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { vapidKeys } from "@/lib/push";

export const dynamic = "force-dynamic";

/** Öffentlicher Schlüssel, den das Handy zum Anmelden für Mitteilungen braucht. */
export async function GET() {
  const supabase = await supabaseServer();
  const { data } = await supabase.rpc("is_admin");
  if (data !== true) return NextResponse.json({ error: "Nur für Manon." }, { status: 403 });
  const { publicKey } = await vapidKeys();
  return NextResponse.json({ publicKey });
}
