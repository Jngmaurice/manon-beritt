"use server";
import { supabaseServer, supabaseService } from "@/lib/supabase/server";
import { loginEmail, normalizeUsername, passwordError, usernameError } from "@/lib/username";

type Result = { ok: true } | { ok: false; error: string };

export type MemberInput = {
  name: string;
  username: string;
  password: string;
  color: string;
  can_book: boolean;
  can_cancel: boolean;
  sees_names: boolean;
  horse_name?: string;
  horse_stable?: string;
};

async function requireAdmin(): Promise<string | null> {
  const supabase = await supabaseServer();
  const { data } = await supabase.rpc("is_admin");
  return data === true ? null : "Nur Manon darf Benutzer verwalten.";
}

/** Legt einen neuen Benutzer mit Benutzername + Passwort an. */
export async function createMember(input: MemberInput): Promise<Result> {
  const denied = await requireAdmin();
  if (denied) return { ok: false, error: denied };
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Bitte gib einen Namen ein." };
  const err = usernameError(input.username) ?? passwordError(input.password);
  if (err) return { ok: false, error: err };

  const username = normalizeUsername(input.username);
  const service = supabaseService();
  const { data, error } = await service.auth.admin.createUser({
    email: loginEmail(username),
    password: input.password,
    email_confirm: true,
    user_metadata: { name, username },
  });
  if (error || !data.user) {
    const msg = /already|registered|exists|duplicate/i.test(error?.message ?? "")
      ? `Den Benutzernamen „${username}“ gibt es schon. Bitte wähle einen anderen.`
      : error?.message ?? "Anlegen fehlgeschlagen.";
    return { ok: false, error: msg };
  }

  const { error: upd } = await service
    .from("profiles")
    .update({ name, color: input.color, can_book: input.can_book, can_cancel: input.can_cancel, sees_names: input.sees_names })
    .eq("id", data.user.id);
  if (upd) return { ok: false, error: upd.message };

  const horse = input.horse_name?.trim();
  if (horse) {
    const { error: hErr } = await service
      .from("horses")
      .insert({ owner_id: data.user.id, name: horse, stable: input.horse_stable?.trim() || null });
    if (hErr) return { ok: false, error: `Benutzer angelegt, aber das Pferd konnte nicht gespeichert werden: ${hErr.message}` };
  }
  return { ok: true };
}

/** Manon setzt ein neues Passwort für einen Benutzer (z. B. wenn es vergessen wurde). */
export async function setMemberPassword(userId: string, password: string): Promise<Result> {
  const denied = await requireAdmin();
  if (denied) return { ok: false, error: denied };
  const err = passwordError(password);
  if (err) return { ok: false, error: err };
  const service = supabaseService();
  const { data: prof } = await service.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (!prof) return { ok: false, error: "Benutzer nicht gefunden." };
  if (prof.role === "admin") return { ok: false, error: "Dein eigenes Passwort änderst du unter Einstellungen." };
  const { error } = await service.auth.admin.updateUserById(userId, { password });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
