"use client";
import { useState } from "react";
import { useProfile } from "@/components/ProfileContext";
import { useHorses, type HorseWithOwner } from "@/components/useHorses";
import { useOwners } from "@/components/useOwners";
import { Empty, ErrorBox, Loading, PageTitle, Sheet, Toggle } from "@/components/ui";
import { IconPlus } from "@/components/Icons";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

export function PferdeView() {
  const me = useProfile();
  const { horses, loading, error, reload } = useHorses();
  const [edit, setEdit] = useState<HorseWithOwner | "new" | null>(null);
  const [showInactive, setShowInactive] = useState(false);

  const visible = horses.filter((h) => showInactive || h.active);
  const groups = new Map<string, { name: string; color: string; horses: HorseWithOwner[] }>();
  for (const h of visible) {
    const key = h.owner_id;
    if (!groups.has(key)) groups.set(key, { name: h.owner?.name ?? "", color: h.owner?.color ?? "#999", horses: [] });
    groups.get(key)!.horses.push(h);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={me.isAdmin ? "Pferde" : "Meine Pferde"}>
        {me.isAdmin && (
          <button className="btn-primary" onClick={() => setEdit("new")}>
            <IconPlus className="h-5 w-5" /> Pferd anlegen
          </button>
        )}
      </PageTitle>

      {me.isAdmin && (
        <label className="mb-4 flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} className="h-4 w-4" />
          Deaktivierte Pferde anzeigen
        </label>
      )}

      <ErrorBox>{error}</ErrorBox>
      {loading && <Loading />}
      {!loading && !visible.length && (
        <Empty title="Noch keine Pferde">
          {me.isAdmin ? "Lege zuerst einen Besitzer an und dann sein Pferd." : "Manon hat für dich noch kein Pferd eingetragen."}
        </Empty>
      )}

      <div className="space-y-6">
        {[...groups.entries()].map(([id, g]) => (
          <section key={id}>
            {me.isAdmin && (
              <h2 className="mb-2 flex items-center gap-2 font-semibold">
                <span className="h-3 w-3 rounded-full" style={{ background: g.color }} /> {g.name}
              </h2>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {g.horses.map((h) => (
                <article key={h.id} className={`card p-4 ${h.active ? "" : "opacity-60"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-xl">{h.name}</h3>
                    {!h.active && <span className="chip bg-surface-2 text-muted">deaktiviert</span>}
                  </div>
                  <dl className="mt-2 space-y-1 text-sm">
                    <div>
                      <dt className="inline font-semibold">Stall: </dt>
                      <dd className="inline text-muted">{h.stable || "–"}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold">Besonderheiten beim Reiten</dt>
                      <dd className="whitespace-pre-wrap text-muted">{h.notes || "–"}</dd>
                    </div>
                  </dl>
                  {me.isAdmin && (
                    <button className="btn-secondary mt-3 min-h-10 w-full" onClick={() => setEdit(h)}>Bearbeiten</button>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>

      {edit && (
        <HorseSheet
          horse={edit === "new" ? null : edit}
          onClose={() => setEdit(null)}
          onDone={() => {
            setEdit(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

function HorseSheet({ horse, onClose, onDone }: { horse: HorseWithOwner | null; onClose: () => void; onDone: () => void }) {
  const { owners } = useOwners();
  const [ownerId, setOwnerId] = useState(horse?.owner_id ?? "");
  const [name, setName] = useState(horse?.name ?? "");
  const [stable, setStable] = useState(horse?.stable ?? "");
  const [notes, setNotes] = useState(horse?.notes ?? "");
  const [active, setActive] = useState(horse?.active ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const owner = ownerId || owners?.[0]?.id || "";

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const row = { owner_id: owner, name: name.trim(), stable: stable.trim() || null, notes: notes.trim() || null, active };
    const sb = supabaseBrowser();
    const { error } = horse ? await sb.from("horses").update(row).eq("id", horse.id) : await sb.from("horses").insert(row);
    setBusy(false);
    if (error) setError(friendlyError(error));
    else onDone();
  }

  return (
    <Sheet open onClose={onClose} title={horse ? `${horse.name} bearbeiten` : "Neues Pferd"}>
      <form className="space-y-4" onSubmit={save}>
        <div>
          <label className="label" htmlFor="owner">Besitzer</label>
          {owners && !owners.length ? (
            <p className="text-sm text-danger">Bitte lege zuerst unter Verwaltung → Besitzer jemanden an.</p>
          ) : (
            <select id="owner" className="input" value={owner} onChange={(e) => setOwnerId(e.target.value)} required>
              {owners?.map((o) => (
                <option key={o.id} value={o.id}>{o.name}{o.active ? "" : " (deaktiviert)"}</option>
              ))}
            </select>
          )}
        </div>
        <div>
          <label className="label" htmlFor="hname">Name</label>
          <input id="hname" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="stable">Stall</label>
          <input id="stable" className="input" placeholder="z. B. Hof Lindenau, Box 4" value={stable} onChange={(e) => setStable(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="notes">Besonderheiten beim Reiten</label>
          <textarea
            id="notes"
            className="input min-h-24 py-3"
            placeholder="z. B. Schreckhaft bei Planen, warm reiten mind. 15 Min, Gebiss: Olivenkopf"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <Toggle label="Aktiv" hint="Deaktivierte Pferde können nicht gebucht werden." checked={active} onChange={setActive} />
        <ErrorBox>{error}</ErrorBox>
        <button className="btn-primary w-full" disabled={busy || !name.trim() || !owner}>
          {busy ? "Wird gespeichert …" : "Speichern"}
        </button>
      </form>
    </Sheet>
  );
}
