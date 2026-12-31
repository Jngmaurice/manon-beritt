"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { useProfile } from "./ProfileContext";
import { IconCalendar, IconHorse, IconList, IconSettings } from "./Icons";

export function AppNav() {
  const me = useProfile();
  const path = usePathname();
  const items = [
    { href: "/kalender", label: "Kalender", icon: IconCalendar },
    { href: "/termine", label: me.isAdmin ? "Termine" : "Meine Termine", icon: IconList },
    { href: "/pferde", label: "Pferde", icon: IconHorse },
    ...(me.isAdmin ? [{ href: "/admin", label: "Verwaltung", icon: IconSettings }] : []),
  ];
  const active = (href: string) => path === href || path.startsWith(href + "/");

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/kalender" aria-label="Zum Kalender">
            <Logo compact />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Hauptnavigation">
            {items.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                className={`rounded-xl px-4 py-2 font-semibold transition ${
                  active(it.href) ? "bg-forest-soft text-forest" : "text-muted hover:bg-surface-2 hover:text-ink"
                }`}
              >
                {it.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-muted sm:inline">{me.name}</span>
            <form action="/auth/abmelden" method="post">
              <button className="rounded-xl px-3 py-2 text-sm font-semibold text-muted hover:bg-surface-2">Abmelden</button>
            </form>
          </div>
        </div>
      </header>

      {/* Untere Leiste auf dem Handy */}
      <nav
        aria-label="Hauptnavigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="mx-auto flex max-w-md">
          {items.map((it) => {
            const Icon = it.icon;
            const on = active(it.href);
            return (
              <Link
                key={it.href}
                href={it.href}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-semibold ${on ? "text-forest" : "text-muted"}`}
                aria-current={on ? "page" : undefined}
              >
                <Icon className="h-6 w-6" />
                {it.label.replace("Meine ", "")}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
