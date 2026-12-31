"use client";
import { useState } from "react";
import {
  DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useOwners } from "@/components/useOwners";
import { useHorses } from "@/components/useHorses";
import Link from "next/link";
import { Empty, ErrorBox, Loading, OWNER_COLORS, PageTitle, Sheet, Toggle } from "@/components/ui";
import { IconGrip, IconPlus } from "@/components/Icons";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import type { Profile } from "@/lib/types";
import { createMember, setMemberPassword } from "./actions";
import { normalizeUsername } from "@/lib/username";

export default function BesitzerPage() {
  const { owners, setOwners, error, reload } = useOwners();
  const { horses, reload: reloadHorses } = useHorses();
  const horseCount = (id: string) => horses.filter((h) => h.owner_id === id && h.active).length;
  const [edit, setEdit] = useState<Profile | "new" | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function onDragEnd(e: DragEndEvent) {
    if (!owners || !e.over || e.active.id === e.over.id) return;
    const from = owners.findIndex((o) => o.id === e.active.id);
    const to = owners.findIndex((o) => o.id === e.over!.id);
    const next = arrayMove(owners, from, to);
    setOwners(next);
    const { error } = await supabaseBrowser().rpc("reorder_owners", { p_ids: next.map((o) => o.id) });
    if (error) {
      setSaveError(friendlyError(error));
      reload();
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Besitzer" sub="Reihenfolge per Ziehen am Griff ändern">
        <button className="btn-primary" onClick={() => setEdit("new")}>
          <IconPlus className="h-5 w-5" /> Neuer Benutzer
        </button>
      </PageTitle>
      <ErrorBox>{error || saveError}</ErrorBox>
      {!owners && !error && <Loading />}
      {owners && !owners.length && (
        <Empty title="Noch keine Besitzer">Lege die Besitzer deiner Pferde an – mit Benutzername und Passwort, das du ihnen weitergibst.</Empty>
      )}
      {owners && owners.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={owners.map((o) => o.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-2">
              {owners.map((o) => (
                <OwnerRow key={o.id} owner={o} horses={horseCount(o.id)} onEdit={() => setEdit(o)} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
      {edit && (
        <OwnerSheet
          owner={edit === "new" ? null : edit}
          usedColors={(owners ?? []).map((o) => o.color)}
          onClose={() => setEdit(null)}
          onDone={() => {
            setEdit(null);
            reload();
            reloadHorses();
          }}
        />
      )}
    </div>
  );
}

function OwnerRow({ owner: o, horses, onEdit }: { owner: Profile; horses: number; onEdit: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: o.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`card flex items-center gap-2 p-2.5 sm:gap-3 sm:p-3 ${isDragging ? "z-10 shadow-lg" : ""} ${o.active ? "" : "opacity-60"}`}
    >
      <button
        className="touch-none cursor-grab rounded-lg p-1.5 text-muted hover:bg-surface-2 active:cursor-grabbing"
        aria-label={`${o.name} verschieben`}
        {...attributes}
        {...listeners}
      >
        <IconGrip />
      </button>
      <span className="h-8 w-8 shrink-0 rounded-full sm:h-10 sm:w-10" style={{ background: o.color }} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{o.name}</p>
        <p className="truncate text-sm text-muted">Benutzername: {o.username}</p>
        <div className="mt-1 flex flex-wrap gap-1">
          {!o.active && <span className="chip bg-surface-2 text-muted">deaktiviert</span>}
          {horses === 0 ? (
            <Link href="/pferde" className="chip whitespace-nowrap bg-warn-soft text-warn underline">kein Pferd – anlegen</Link>
          ) : (
            <span className="chip whitespace-nowrap bg-surface-2 text-muted">{horses === 1 ? "1 Pferd" : `${horses} Pferde`}</span>
          )}
          <span className={`chip whitespace-nowrap ${o.can_book ? "bg-forest-soft text-forest" : "bg-surface-2 text-muted"}`}>
            {o.can_book ? "darf buchen" : "nur ansehen"}
          </span>
          {o.can_cancel && <span className="chip whitespace-nowrap bg-forest-soft text-forest">darf absagen</span>}
          <span className="chip whitespace-nowrap bg-surface-2 text-muted">{o.sees_names ? "sieht Namen" : "sieht nur „belegt“"}</span>
        </div>
      </div>
      <button className="btn-secondary min-h-10 shrink-0 px-3 text-sm" onClick={onEdit}>Ändern</button>
    </li>
  );
}

function OwnerSheet({
  owner, usedColors, onClose, onDone,
}: { owner: Profile | null; usedColors: string[]; onClose: () => void; onDone: () => void }) {
  const firstFree = OWNER_COLORS.find((c) => !usedColors.includes(c)) ?? OWNER_COLORS[0];
  const [name, setName] = useState(owner?.name ?? "");
  const [username, setUsername] = useState(owner?.username ?? "");
  const [password, setPassword] = useState("");
  const [newPw, setNewPw] = useState("");
  const [horseName, setHorseName] = useState("");
  const [horseStable, setHorseStable] = useState("");
  const [pwInfo, setPwInfo] = useState<string | null>(null);
  const [color, setColor] = useState(owner?.color ?? firstFree);
  const [canBook, setCanBook] = useState(owner?.can_book ?? true);
  const [canCancel, setCanCancel] = useState(owner?.can_cancel ?? true);
  const [seesNames, setSeesNames] = useState(owner?.sees_names ?? false);
  const [active, setActive] = useState(owner?.active ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invited, setInvited] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    if (!owner) {
      const res = await createMember({ username, password, name, color, can_book: canBook, can_cancel: canCancel, sees_names: seesNames, horse_name: horseName, horse_stable: horseStable });
      setBusy(false);
      if (!res.ok) return setError(res.error);
      setInvited(true);
      return;
    }
    const { error } = await supabaseBrowser()
      .from("profiles")
      .update({ name: name.trim(), color, can_book: canBook, can_cancel: canCancel, sees_names: seesNames, active })
      .eq("id", owner.id);
    setBusy(false);
    if (error) setError(friendlyError(error));
    else onDone();
  }

  async function resetPassword() {
    if (!owner) return;
    setBusy(true);
    setError(null);
    setPwInfo(null);
    const res = await setMemberPassword(owner.id, newPw);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setPwInfo(`Neues Passwort gespeichert. Gib es ${owner.name} weiter.`);
    setNewPw("");
  }

  if (invited) {
    return (
      <Sheet open onClose={onDone} title="Benutzer angelegt ✓">
        <div className="space-y-4">
          <p>
            <strong>{name}</strong> kann sich jetzt anmelden. Schick ihr/ihm den Link zur App und diese Zugangsdaten:
          </p>
          <div className="rounded-xl bg-surface-2 p-4">
            <p>Benutzername: <strong>{normalizeUsername(username)}</strong></p>
            <p>Passwort: <strong>{password}</strong></p>
          </div>
          {!horseName.trim() && <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">Noch kein Pferd eingetragen – leg es unter „Pferde“ an, sonst kann {name} nicht buchen.</p>}
          <button className="btn-primary w-full" onClick={onDone}>Fertig</button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open onClose={onClose} title={owner ? `${owner.name} bearbeiten` : "Benutzer anlegen"}>
      <form className="space-y-4" onSubmit={save}>
        <div>
          <label className="label" htmlFor="oname">Name</label>
          <input id="oname" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="ouser">Benutzername (zum Anmelden)</label>
          {owner ? (
            <p className="input flex items-center text-muted">{owner.username}</p>
          ) : (
            <>
              <input id="ouser" className="input" required autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="z. B. Sabine" value={username} onChange={(e) => setUsername(e.target.value)} />
              {username && normalizeUsername(username) !== username && (
                <p className="mt-1 text-sm text-muted">Wird gespeichert als „{normalizeUsername(username)}“ – Groß-/Kleinschreibung ist beim Anmelden egal.</p>
              )}
            </>
          )}
        </div>
        {!owner && (
          <div>
            <label className="label" htmlFor="opw">Passwort (mind. 8 Zeichen)</label>
            <input id="opw" className="input" required autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />
            <p className="mt-1 text-sm text-muted">Du gibst es der Person weiter. Sie kann es später selbst ändern.</p>
          </div>
        )}
        {!owner && (
          <div className="space-y-3 rounded-xl border border-line p-3">
            <p className="font-semibold">Pferd <span className="font-normal text-muted">(nötig zum Buchen)</span></p>
            <div>
              <label className="label" htmlFor="ohorse">Name des Pferdes</label>
              <input id="ohorse" className="input" placeholder="z. B. Luna" value={horseName} onChange={(e) => setHorseName(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="ostable">Stall (optional)</label>
              <input id="ostable" className="input" placeholder="z. B. Hof Lindenau" value={horseStable} onChange={(e) => setHorseStable(e.target.value)} />
            </div>
            <p className="text-sm text-muted">Weitere Pferde und Besonderheiten trägst du unter „Pferde“ ein.</p>
          </div>
        )}
        <div>
          <span className="label">Farbe im Kalender</span>
          <div className="flex flex-wrap gap-2">
            {OWNER_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-11 w-11 rounded-full border-4 transition ${color === c ? "border-ink" : "border-transparent"}`}
                style={{ background: c }}
                aria-label={`Farbe ${c}`}
                aria-pressed={color === c}
              />
            ))}
            <label className="flex h-11 items-center gap-2 rounded-full border border-line px-3 text-sm">
              Eigene
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-6 w-6 cursor-pointer" />
            </label>
          </div>
        </div>
        <div className="space-y-2">
          <span className="label">Berechtigungen</span>
          <Toggle label="Darf buchen" hint="Aus = kann den Kalender nur ansehen" checked={canBook} onChange={setCanBook} />
          <Toggle label="Darf selbst absagen" hint="Innerhalb der Absagefrist" checked={canCancel} onChange={setCanCancel} />
          <Toggle label="Sieht Namen anderer" hint="Aus = fremde Termine erscheinen nur als „belegt“" checked={seesNames} onChange={setSeesNames} />
          {owner && <Toggle label="Zugang aktiv" hint="Deaktivierte Besitzer können sich nicht mehr anmelden" checked={active} onChange={setActive} />}
        </div>
        {owner && (
          <div className="space-y-2 rounded-xl border border-line p-3">
            <label className="label" htmlFor="npw">Neues Passwort vergeben (z. B. wenn vergessen)</label>
            <div className="flex gap-2">
              <input id="npw" className="input" autoComplete="off" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
              <button type="button" className="btn-secondary shrink-0" disabled={busy || newPw.length < 8} onClick={resetPassword}>Setzen</button>
            </div>
            {pwInfo && <p className="text-sm text-free">{pwInfo}</p>}
          </div>
        )}
        <ErrorBox>{error}</ErrorBox>
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Wird gespeichert …" : owner ? "Speichern" : "Benutzer anlegen"}
        </button>
      </form>
    </Sheet>
  );
}
