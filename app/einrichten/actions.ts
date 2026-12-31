"use server";
import { supabaseService } from "@/lib/supabase/server";
import { loginEmail, normalizeUsername, passwordError, usernameError } from "@/lib/username";

export async function adminExists(): Promise<boolean> {
  const { count, error } = await supabaseService()
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin");
  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
}

/** Einmalige Einrichtung: legt das Admin-Konto an – nur solange es noch keins gibt. */
export async function setupAdmin(input: { name: string; username: string; password: string }) {
  if (await adminExists()) return { ok: false as const, error: "Die App ist bereits eingerichtet." };
  const uErr = usernameError(input.username) ?? passwordError(input.password);
  if (uErr) return { ok: false as const, error: uErr };

  const username = normalizeUsername(input.username);
  const { error } = await supabaseService().auth.admin.createUser({
    email: loginEmail(username),
    password: input.password,
    email_confirm: true,
    user_metadata: { name: input.name.trim() || "Manon Theobald", username },
    app_metadata: { role: "admin" },
  });
  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const };
}
