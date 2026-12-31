// Anmeldung nur mit Benutzername + Passwort.
// Supabase braucht intern eine E-Mail-Adresse – wir bilden sie aus dem
// Benutzernamen. An diese Adresse wird nie etwas verschickt.

export const LOGIN_DOMAIN = "benutzer.beritt.app";

/** "Manon" -> "manon", "Lea Müller" -> "lea.mueller" */
export function normalizeUsername(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/\s+/g, ".")
    .replace(/[^a-z0-9._-]/g, "");
}

export function usernameError(input: string): string | null {
  const u = normalizeUsername(input);
  if (u.length < 2) return "Der Benutzername braucht mindestens 2 Zeichen.";
  if (u.length > 40) return "Der Benutzername ist zu lang (höchstens 40 Zeichen).";
  return null;
}

export function loginEmail(username: string): string {
  return `${normalizeUsername(username)}@${LOGIN_DOMAIN}`;
}

export function passwordError(pw: string): string | null {
  if (pw.length < 8) return "Das Passwort braucht mindestens 8 Zeichen.";
  return null;
}
