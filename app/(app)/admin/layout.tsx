import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

// Serverseitige Prüfung: nur Manon kommt in die Verwaltung.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await supabaseServer();
  const { data } = await supabase.rpc("is_admin");
  if (data !== true) redirect("/kalender");
  return <>{children}</>;
}
