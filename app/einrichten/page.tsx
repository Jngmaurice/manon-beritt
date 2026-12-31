import Link from "next/link";
import { Logo } from "@/components/Logo";
import { adminExists } from "./actions";
import { SetupForm } from "./SetupForm";

export const metadata = { title: "Einrichten" };
export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const done = await adminExists();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
      <div className="flex justify-center">
        <Logo />
      </div>
      <div className="card p-6 shadow-sm">
        {done ? (
          <>
            <h1 className="font-display text-2xl">Schon eingerichtet ✓</h1>
            <p className="mt-2 text-muted">Das Verwaltungskonto gibt es bereits. Diese Seite ist deshalb gesperrt.</p>
            <Link href="/login" className="btn-primary mt-5 w-full">Zur Anmeldung</Link>
          </>
        ) : (
          <>
            <h1 className="font-display text-2xl">App einrichten</h1>
            <p className="mt-1 text-muted">
              Lege einmalig das Verwaltungskonto an. Es hat alle Rechte und kann weitere Benutzer anlegen. Danach ist diese Seite gesperrt.
            </p>
            <SetupForm />
          </>
        )}
      </div>
    </main>
  );
}
