/** Macht aus Supabase-Fehlern verständliche Sätze. */
export function friendlyError(err: unknown): string {
  const e = err as { message?: string; code?: string } | null;
  const msg = e?.message ?? "";
  if (!msg) return "Etwas ist schiefgelaufen. Bitte versuche es noch einmal.";
  if (/Failed to fetch|NetworkError|network/i.test(msg))
    return "Keine Verbindung. Bitte prüfe dein Internet und versuche es erneut.";
  if (/JWT|session|not authenticated/i.test(msg)) return "Du bist nicht mehr angemeldet. Bitte melde dich neu an.";
  if (/row-level security|permission denied/i.test(msg)) return "Dafür fehlt dir die Berechtigung.";
  if (/Signups not allowed|not found|User not found/i.test(msg))
    return "Diese E-Mail-Adresse ist nicht freigeschaltet. Bitte wende dich an Manon.";
  if (/Token has expired|invalid/i.test(msg) && /otp|token/i.test(msg))
    return "Der Code ist falsch oder abgelaufen. Bitte fordere einen neuen an.";
  if (/rate limit|too many/i.test(msg)) return "Zu viele Versuche. Bitte warte kurz und versuche es dann erneut.";
  return msg;
}

export const NEEDS_CONFIRM = "P0002";
