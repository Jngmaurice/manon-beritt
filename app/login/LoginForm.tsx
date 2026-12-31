"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { loginEmail, normalizeUsername } from "@/lib/username";

export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!normalizeUsername(username)) return setError("Bitte gib deinen Benutzernamen ein.");
    setBusy(true);
    setError(null);
    const { error } = await supabaseBrowser().auth.signInWithPassword({
      email: loginEmail(username),
      password,
    });
    if (error) {
      setBusy(false);
      return setError(
        /invalid login credentials|invalid_credentials/i.test(error.message)
          ? "Benutzername oder Passwort stimmt nicht. Passwort vergessen? Manon kann dir ein neues geben."
          : friendlyError(error),
      );
    }
    router.replace("/kalender");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-5 space-y-4">
      <div>
        <label htmlFor="user" className="label">Benutzername</label>
        <input
          id="user"
          required
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="input"
          placeholder="z. B. Sabine"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor="pw" className="label">Passwort</label>
        <div className="relative">
          <input
            id="pw"
            type={show ? "text" : "password"}
            required
            autoComplete="current-password"
            className="input pr-24"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-3 py-1.5 text-sm font-semibold text-forest hover:bg-forest-soft"
          >
            {show ? "Verbergen" : "Anzeigen"}
          </button>
        </div>
      </div>
      <button className="btn-primary w-full" disabled={busy || !username || !password}>
        {busy ? "Wird geprüft …" : "Anmelden"}
      </button>
      {error && (
        <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
