"use client";
import { useCallback, useEffect, useState } from "react";
import { AffectedList, Empty, ErrorBox, Loading, PageTitle } from "@/components/ui";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError, NEEDS_CONFIRM } from "@/lib/errors";
import { addDays, berlinDay, longDate, weekdayShort } from "@/lib/time";
import type { AffectedBooking, CalBlock } from "@/lib/types";

const KINDS = [
  { v: "urlaub", l: "Urlaub" },
  { v: "krank", l: "Krank" },
  { v: "sonstiges", l: "Sonstiges" },
] as const;

export default function SperrenPage() {
  const today = berlinDay(new Date());
  const [blocks, setBlocks] = useState<CalBlock[] | null>(null);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [kind, setKind] = useState<CalBlock["kind"]>("urlaub");
  const [reason, setReason] = useState("");
  const [affected, setAffected] = useState<AffectedBooking[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser()
      .from("blocked_periods")
      .select("*")
      .gte("to_day", addDays(today, -60))
      .order("from_day", { ascending: false });
    if (error) setError(friendlyError(error));
    else setBlocks(data as CalBlock[]);
  }, [today]);

  useEffect(() => {
    load();
  }, [load]);

  async function submit(force: boolean) {
    setBusy(true);
    setError(null);
    setDone(null);
    const sb = supabaseBrowser();
    const res = await sb.rpc("add_block", { p_from: from, p_to: to, p_kind: kind, p_reason: reason, p_force: force });
    if (res.error?.code === NEEDS_CONFIRM) {
      const a = await sb.rpc("block_affected", { p_from: from, p_to: to });
      setBusy(false);
      if (a.error) return setError(friendlyError(a.error));
      return setAffected(a.data as AffectedBooking[]);
    }
    setBusy(false);
    if (res.error) return setError(friendlyError(res.error));
    setDone(
      affected?.length
        ? `Gesperrt. ${affected.length} Buchung(en) wurden abgesagt – die Besitzer sehen das unter „Meine Termine“.`
        : "Gesperrt.",
    );
    setAffected(null);
    setReason("");
    load();
  }

  async function remove(id: string) {
    const { error } = await supabaseBrowser().from("blocked_periods").delete().eq("id", id);
    if (error) setError(friendlyError(error));
    else load();
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Urlaub & Krankheit" sub="An gesperrten Tagen kann niemand buchen." />

      <div className="card mb-8 space-y-4 p-4">
        {affected ? (
          <>
            <AffectedList items={affected} action="werden abgesagt" />
            <ErrorBox>{error}</ErrorBox>
            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setAffected(null)}>Zurück</button>
              <button className="btn-danger flex-1" disabled={busy} onClick={() => submit(true)}>Sperren und absagen</button>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              {KINDS.map((k) => (
                <button
                  key={k.v}
                  type="button"
                  onClick={() => setKind(k.v)}
                  className={`min-h-12 rounded-xl border font-semibold ${kind === k.v ? "border-forest bg-forest text-forest-ink" : "border-line"}`}
                  aria-pressed={kind === k.v}
                >
                  {k.l}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="bfrom">Von</label>
                <input id="bfrom" type="date" className="input" value={from} onChange={(e) => { setFrom(e.target.value); if (to < e.target.value) setTo(e.target.value); }} />
              </div>
              <div>
                <label className="label" htmlFor="bto">Bis einschließlich</label>
                <input id="bto" type="date" className="input" min={from} value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="breason">Notiz (nur für dich)</label>
              <input id="breason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            <ErrorBox>{error}</ErrorBox>
            {done && <p className="rounded-xl bg-free-soft p-3 text-sm text-free">{done}</p>}
            <button className="btn-primary w-full" disabled={busy || !from || !to} onClick={() => submit(false)}>
              {busy ? "…" : "Tage sperren"}
            </button>
          </>
        )}
      </div>

      <h2 className="mb-2 font-display text-xl">Gesperrte Zeiträume</h2>
      {!blocks && <Loading />}
      {blocks && !blocks.length && <Empty title="Keine Sperren">Schön – keine Ausfälle geplant.</Empty>}
      <ul className="space-y-2">
        {blocks?.map((b) => (
          <li key={b.id} className="card flex items-center justify-between gap-3 p-4">
            <div>
              <p className="font-semibold">
                {KINDS.find((k) => k.v === b.kind)?.l}: {weekdayShort(b.from_day)} {longDate(b.from_day)}
                {b.to_day !== b.from_day && <> – {weekdayShort(b.to_day)} {longDate(b.to_day)}</>}
              </p>
              {b.reason && <p className="text-sm text-muted">{b.reason}</p>}
            </div>
            <button className="btn-secondary min-h-10 px-3" onClick={() => remove(b.id)}>Aufheben</button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted">Beim Aufheben werden abgesagte Buchungen nicht automatisch wiederhergestellt.</p>
    </div>
  );
}
