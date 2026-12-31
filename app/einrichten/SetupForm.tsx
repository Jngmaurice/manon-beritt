"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { setupAdmin } from "./actions";
import { supabaseBrowser } from "@/lib/supabase/client";
import { loginEmail } from "@/lib/username";

export function SetupForm() {
  const router = useRouter();
  const [name, setName] = useState("Manon Theobald");
  const [username, setUsername] = useState("Manon");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw !== pw2) return setError("Die beiden Passwörter stimmen nicht überein.");
    setBusy(true);
    setError(null);
    const res = await setupAdmin({ name, username, password: pw });
    if (!res.ok) {
      setBusy(false);
      return setError(res.error);
    }
    await supabaseBrowser().auth.signInWithPassword({ email: loginEmail(username), password: pw });
    router.replace("/kalender");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-5 space-y-4">
      <div>
        <label className="label" htmlFor="sname">Name</label>
        <input id="sname" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="suser">Benutzername</label>
        <input id="suser" className="input" required autoCapitalize="none" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="spw">Passwort (mind. 8 Zeichen)</label>
        <input id="spw" type="password" className="input" required autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="spw2">Passwort wiederholen</label>
        <input id="spw2" type="password" className="input" required autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
      </div>
      {error && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
      <button className="btn-primary w-full" disabled={busy || !pw || !username}>
        {busy ? "Wird eingerichtet …" : "Konto anlegen und loslegen"}
      </button>
    </form>
  );
}
