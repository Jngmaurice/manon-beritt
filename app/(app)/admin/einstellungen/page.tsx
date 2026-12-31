"use client";
import { useEffect, useState } from "react";
import { ErrorBox, Loading, PageTitle } from "@/components/ui";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { PasswordCard } from "@/components/PasswordCard";
import { PushCard } from "@/components/PushCard";

const BUFFERS = [0, 5, 10, 15, 20, 30];
const DEADLINES = [0, 2, 6, 12, 24, 48, 72];

export default function EinstellungenPage() {
  const [buffer, setBuffer] = useState<number | null>(null);
  const [hours, setHours] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    supabaseBrowser()
      .from("settings")
      .select("buffer_minutes, cancel_hours")
      .eq("id", 1)
      .single()
      .then(({ data, error }) => {
        if (error) setError(friendlyError(error));
        else {
          setBuffer(data.buffer_minutes);
          setHours(data.cancel_hours);
        }
      });
  }, []);

  async function save() {
    setBusy(true);
    setError(null);
    setSaved(false);
    const { error } = await supabaseBrowser()
      .from("settings")
      .update({ buffer_minutes: buffer, cancel_hours: hours, updated_at: new Date().toISOString() })
      .eq("id", 1);
    setBusy(false);
    if (error) setError(friendlyError(error));
    else setSaved(true);
  }

  if (buffer === null || hours === null) return error ? <ErrorBox>{error}</ErrorBox> : <Loading />;

  return (
    <div className="mx-auto max-w-xl">
      <PageTitle title="Einstellungen" />
      <div className="card space-y-6 p-5">
        <div>
          <p className="font-semibold">Pufferzeit zwischen Terminen</p>
          <p className="mb-3 text-sm text-muted">Zeit zum Umsatteln oder Wechseln. Gilt für neue und geänderte Buchungen.</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {BUFFERS.map((b) => (
              <button
                key={b}
                onClick={() => setBuffer(b)}
                className={`min-h-12 rounded-xl border font-semibold ${buffer === b ? "border-forest bg-forest text-forest-ink" : "border-line"}`}
                aria-pressed={buffer === b}
              >
                {b === 0 ? "Keine" : `${b} Min`}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="font-semibold">Absagefrist für Besitzer</p>
          <p className="mb-3 text-sm text-muted">Bis wie viele Stunden vorher Besitzer selbst ändern oder absagen dürfen. Du selbst kannst immer.</p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {DEADLINES.map((h) => (
              <button
                key={h}
                onClick={() => setHours(h)}
                className={`min-h-12 rounded-xl border font-semibold ${hours === h ? "border-forest bg-forest text-forest-ink" : "border-line"}`}
                aria-pressed={hours === h}
              >
                {h === 0 ? "Keine" : `${h} h`}
              </button>
            ))}
          </div>
        </div>
        <ErrorBox>{error}</ErrorBox>
        {saved && <p className="rounded-xl bg-free-soft p-3 text-sm text-free">Gespeichert ✓</p>}
        <button className="btn-primary w-full" onClick={save} disabled={busy}>{busy ? "…" : "Speichern"}</button>
      </div>
      <PushCard />
      <PasswordCard />
    </div>
  );
}
