"use client";
import { useState } from "react";
import { ErrorBox } from "./ui";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

/** Eigenes Passwort setzen oder ändern */
export function PasswordCard() {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (pw.length < 8) return setError("Bitte mindestens 8 Zeichen verwenden.");
    if (pw !== pw2) return setError("Die beiden Passwörter stimmen nicht überein.");
    setBusy(true);
    const { error } = await supabaseBrowser().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setError(friendlyError(error));
    setPw("");
    setPw2("");
    setSaved(true);
  }

  return (
    <form onSubmit={save} className="card mt-6 space-y-4 p-5">
      <div>
        <p className="font-semibold">Passwort ändern</p>
        <p className="text-sm text-muted">Danach meldest du dich mit deinem Benutzernamen und dem neuen Passwort an.</p>
      </div>
      <div>
        <label className="label" htmlFor="npw">Neues Passwort</label>
        <input id="npw" type="password" autoComplete="new-password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="npw2">Neues Passwort wiederholen</label>
        <input id="npw2" type="password" autoComplete="new-password" className="input" value={pw2} onChange={(e) => setPw2(e.target.value)} />
      </div>
      <ErrorBox>{error}</ErrorBox>
      {saved && <p className="rounded-xl bg-free-soft p-3 text-sm text-free">Passwort gespeichert ✓</p>}
      <button className="btn-secondary w-full" disabled={busy || !pw}>{busy ? "…" : "Passwort speichern"}</button>
    </form>
  );
}
