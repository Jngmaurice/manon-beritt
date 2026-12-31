"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useProfile } from "@/components/ProfileContext";
import { PasswordCard } from "@/components/PasswordCard";
import { Empty, ErrorBox, Loading, PageTitle } from "@/components/ui";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { berlinDay, dayHeading, formatRange } from "@/lib/time";

type Row = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: "gebucht" | "geritten" | "abgesagt";
  note: string | null;
  ride_note: string | null;
  cancel_reason: string | null;
  horse: { name: string } | null;
  owner: { name: string; color: string } | null;
};

export function TermineView() {
  const me = useProfile();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"kommend" | "vergangen" | "abgesagt">("kommend");

  const load = useCallback(async () => {
    const since = new Date(Date.now() - 120 * 86400_000).toISOString();
    const { data, error } = await supabaseBrowser()
      .from("bookings")
      .select("id, starts_at, ends_at, status, note, ride_note, cancel_reason, horse:horses(name), owner:profiles!bookings_owner_id_fkey(name, color)")
      .gte("starts_at", since)
      .order("starts_at");
    if (error) setError(friendlyError(error));
    else setRows(data as unknown as Row[]);
  }, []);

  useEffect(() => {
    load();
    const sb = supabaseBrowser();
    const ch = sb
      .channel("termine")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "calendar_events" }, () => load())
      .subscribe();
    return () => {
      sb.removeChannel(ch);
    };
  }, [load]);

  const now = Date.now();
  const list = (rows ?? []).filter((r) => {
    if (tab === "abgesagt") return r.status === "abgesagt";
    if (r.status === "abgesagt") return false;
    const upcoming = new Date(r.ends_at).getTime() >= now;
    return tab === "kommend" ? upcoming : !upcoming;
  });
  if (tab !== "kommend") list.reverse();

  const [icalUrl, setIcalUrl] = useState("");
  useEffect(() => {
    setIcalUrl(`${window.location.origin.replace(/^http/, "webcal")}/api/ical/${me.ical_token}`);
  }, [me.ical_token]);
  const [copied, setCopied] = useState(false);

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={me.isAdmin ? "Alle Termine" : "Meine Termine"} sub={me.isAdmin ? "Alle Buchungen der Besitzer" : undefined} />

      <div className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1" role="tablist">
        {(["kommend", "vergangen", "abgesagt"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`min-h-11 rounded-xl font-semibold capitalize ${tab === t ? "bg-surface shadow-sm" : "text-muted"}`}
          >
            {t === "kommend" ? "Kommend" : t === "vergangen" ? "Vergangen" : "Abgesagt"}
          </button>
        ))}
      </div>

      {error && <ErrorBox>{error}</ErrorBox>}
      {!rows && !error && <Loading />}
      {rows && !list.length && (
        <Empty title={tab === "kommend" ? "Keine kommenden Termine" : tab === "vergangen" ? "Noch keine vergangenen Termine" : "Keine Absagen"}>
          {tab === "kommend" && !me.isAdmin && (
            <Link href="/kalender" className="btn-primary mt-3">Zum Kalender</Link>
          )}
        </Empty>
      )}

      <ul className="space-y-3">
        {list.map((r) => (
          <li key={r.id} className="card flex gap-3 p-4">
            <span className="w-1.5 shrink-0 rounded-full" style={{ background: r.owner?.color }} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold">{dayHeading(berlinDay(r.starts_at))}</p>
                <span
                  className={`chip ${
                    r.status === "geritten" ? "bg-free-soft text-free" : r.status === "abgesagt" ? "bg-danger-soft text-danger" : "bg-forest-soft text-forest"
                  }`}
                >
                  {r.status === "geritten" ? "Geritten ✓" : r.status === "abgesagt" ? "Abgesagt" : "Gebucht"}
                </span>
              </div>
              <p className="tabular-nums">
                {formatRange(r.starts_at, r.ends_at)} Uhr · {r.horse?.name}
                {me.isAdmin && <span className="text-muted"> · {r.owner?.name}</span>}
              </p>
              {r.note && <p className="mt-1 text-sm text-muted">Notiz: {r.note}</p>}
              {r.status === "abgesagt" && r.cancel_reason && (
                <p className="mt-1 text-sm text-danger">Grund: {r.cancel_reason}</p>
              )}
              {r.ride_note && (
                <p className="mt-2 rounded-lg bg-free-soft p-2 text-sm">
                  <span className="font-semibold">Manon:</span> {r.ride_note}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="card mt-8 p-4">
        <h2 className="font-display text-lg">Im Handykalender anzeigen</h2>
        <p className="mt-1 text-sm text-muted">
          Abonniere deine Termine – sie erscheinen dann automatisch im Kalender deines Handys und aktualisieren sich selbst.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={icalUrl} className="btn-primary">Kalender abonnieren</a>
          <button
            className="btn-secondary"
            onClick={async () => {
              await navigator.clipboard.writeText(icalUrl.replace(/^webcal/, "https"));
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? "Kopiert ✓" : "Link kopieren"}
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">Diesen Link nicht weitergeben – er zeigt deine Termine.</p>
      </div>
      {!me.isAdmin && (
        <>
          <PasswordCard />
          <p className="mt-2 text-center text-sm text-muted">Angemeldet als <strong>{me.username}</strong></p>
        </>
      )}
    </div>
  );
}
