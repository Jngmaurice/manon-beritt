import Link from "next/link";
import { PageTitle } from "@/components/ui";

export const metadata = { title: "Verwaltung" };

const TILES = [
  { href: "/admin/besitzer", title: "Besitzer", text: "Benutzer anlegen, Passwörter, Farbe, Rechte" },
  { href: "/pferde", title: "Pferde", text: "Profile, Stall, Besonderheiten" },
  { href: "/admin/zeiten", title: "Freie Zeiten", text: "Einzeln oder jede Woche wiederholt" },
  { href: "/admin/sperren", title: "Urlaub & Krankheit", text: "Tage sperren, Buchungen absagen" },
  { href: "/admin/uebersicht", title: "Monatsübersicht", text: "Ritte pro Pferd und Besitzer" },
  { href: "/admin/einstellungen", title: "Einstellungen", text: "Mitteilungen, Pufferzeit, Absagefrist, Passwort" },
];

export default function AdminHome() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Verwaltung" />
      <div className="grid gap-3 sm:grid-cols-2">
        {TILES.map((t) => (
          <Link key={t.href} href={t.href} className="card block p-5 transition hover:border-forest">
            <p className="font-display text-xl">{t.title}</p>
            <p className="mt-1 text-muted">{t.text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
