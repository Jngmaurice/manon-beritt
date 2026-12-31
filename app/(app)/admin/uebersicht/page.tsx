"use client";
import { useCallback, useEffect, useState } from "react";
import { Empty, ErrorBox, Loading, PageTitle } from "@/components/ui";
import { IconLeft, IconRight } from "@/components/Icons";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { berlinDay, monthName } from "@/lib/time";

type Row = {
  owner_id: string;
  owner_name: string;
  color: string;
  horse_id: string;
  horse_name: string;
  geritten: number;
  offen: number;
  abgesagt: number;
  minuten: number;
};

function shiftMonth(m: string, n: number) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export default function UebersichtPage() {
  const [month, setMonth] = useState(berlinDay(new Date()).slice(0, 7));
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (m: string) => {
    setRows(null);
    const { data, error } = await supabaseBrowser().rpc("month_stats", { p_month: `${m}-01` });
    if (error) setError(friendlyError(error));
    else setRows(data as Row[]);
  }, []);

  useEffect(() => {
    load(month);
  }, [month, load]);

  const owners = new Map<string, { name: string; color: string; rows: Row[] }>();
  for (const r of rows ?? []) {
    if (!owners.has(r.owner_id)) owners.set(r.owner_id, { name: r.owner_name, color: r.color, rows: [] });
    owners.get(r.owner_id)!.rows.push(r);
  }
  const total = (rows ?? []).reduce((s, r) => s + r.geritten, 0);
  const [y, m] = month.split("-").map(Number);

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Monatsübersicht" />
      <div className="mb-5 flex items-center justify-between gap-2">
        <button className="btn-secondary h-12 w-12 px-0" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Vorheriger Monat"><IconLeft /></button>
        <p className="font-display text-2xl">{monthName(m)} {y}</p>
        <button className="btn-secondary h-12 w-12 px-0" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Nächster Monat"><IconRight /></button>
      </div>
      <ErrorBox>{error}</ErrorBox>
      {!rows && !error && <Loading />}
      {rows && !rows.length && <Empty title="Keine Termine in diesem Monat" />}
      {rows && rows.length > 0 && (
        <>
          <p className="mb-4 text-muted">
            <strong className="text-ink">{total}</strong> {total === 1 ? "Ritt" : "Ritte"} als geritten markiert
          </p>
          <div className="space-y-4">
            {[...owners.entries()].map(([id, o]) => {
              const sum = o.rows.reduce((s, r) => s + r.geritten, 0);
              return (
                <section key={id} className="card overflow-hidden">
                  <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
                    <span className="flex items-center gap-2 font-semibold">
                      <span className="h-3 w-3 rounded-full" style={{ background: o.color }} /> {o.name}
                    </span>
                    <span className="text-sm text-muted">{sum} geritten</span>
                  </header>
                  <table className="w-full text-sm">
                    <thead className="text-left text-muted">
                      <tr>
                        <th className="px-4 py-2 font-semibold">Pferd</th>
                        <th className="px-2 py-2 text-right font-semibold">Geritten</th>
                        <th className="px-2 py-2 text-right font-semibold">Offen</th>
                        <th className="px-4 py-2 text-right font-semibold">Abgesagt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {o.rows.map((r) => (
                        <tr key={r.horse_id} className="border-t border-line">
                          <td className="px-4 py-2.5 font-semibold">
                            {r.horse_name}
                            {r.minuten > 0 && <span className="block text-xs font-normal text-muted">{(r.minuten / 60).toLocaleString("de-DE", { maximumFractionDigits: 1 })} Std.</span>}
                          </td>
                          <td className="px-2 py-2.5 text-right tabular-nums">{r.geritten}</td>
                          <td className="px-2 py-2.5 text-right tabular-nums text-muted">{r.offen}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-muted">{r.abgesagt}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              );
            })}
          </div>
          <p className="mt-3 text-sm text-muted">„Offen“ = gebucht, aber noch nicht als geritten markiert.</p>
        </>
      )}
    </div>
  );
}
