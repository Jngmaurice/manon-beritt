"use client";
import { useEffect, useRef } from "react";
import { IconClose } from "./Icons";
import type { AffectedBooking } from "@/lib/types";
import { berlinDay, dayHeading, formatRange } from "@/lib/time";

/** Fenster, das auf dem Handy von unten kommt und am Desktop mittig steht. */
export function Sheet({
  open, onClose, title, children,
}: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Schließen" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        className="sheet-in relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-line bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl outline-none sm:max-w-lg sm:rounded-3xl"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-display text-xl leading-tight">{title}</h2>
          <button onClick={onClose} className="-m-2 rounded-full p-2 text-muted hover:bg-surface-2" aria-label="Schließen">
            <IconClose />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ErrorBox({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">
      {children}
    </p>
  );
}

export function InfoBox({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "warn" | "ok" }) {
  const cls = tone === "warn" ? "bg-warn-soft text-warn" : tone === "ok" ? "bg-free-soft text-free" : "bg-forest-soft text-ink";
  return <div className={`rounded-xl p-3 text-sm ${cls}`}>{children}</div>;
}

export function Loading({ label = "Wird geladen …" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-muted" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-forest" />
      {label}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-10 text-center">
      <p className="font-display text-lg">{title}</p>
      {children && <div className="text-muted">{children}</div>}
    </div>
  );
}

export function PageTitle({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-muted">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Toggle({
  label, hint, checked, onChange,
}: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line p-3">
      <span>
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-line transition peer-checked:bg-forest peer-focus-visible:outline-3 peer-focus-visible:outline-sand after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
    </label>
  );
}

/** Liste der Buchungen, die von einer Änderung betroffen wären */
export function AffectedList({ items, action }: { items: AffectedBooking[]; action: string }) {
  return (
    <div className="space-y-3 rounded-xl border border-warn/40 bg-warn-soft p-4">
      <p className="font-semibold text-warn">
        Achtung: {items.length === 1 ? "1 Buchung ist" : `${items.length} Buchungen sind`} betroffen und {action}.
      </p>
      <ul className="space-y-2">
        {items.map((b) => (
          <li key={b.id} className="flex items-center gap-3 rounded-lg bg-surface p-2.5 text-sm">
            <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: b.color }} />
            <span>
              <span className="font-semibold">{b.owner_name}</span> mit {b.horse_name}
              <span className="block text-muted">
                {dayHeading(berlinDay(b.starts_at))}, {formatRange(b.starts_at, b.ends_at)} Uhr
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">Die Besitzer sehen die Absage mit Grund unter „Meine Termine“.</p>
    </div>
  );
}

export const OWNER_COLORS = [
  "#6b8f71", "#b5835a", "#7a9cc6", "#c17c74", "#9a8bc2",
  "#c9a84a", "#5f9ea0", "#8c6d52", "#a3b86c", "#d08c60",
];
