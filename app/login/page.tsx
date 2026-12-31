import { Logo } from "@/components/Logo";
import Link from "next/link";
import { LoginForm } from "./LoginForm";
import { adminExists } from "../einrichten/actions";

export const dynamic = "force-dynamic";

export const metadata = { title: "Anmelden" };

export default async function LoginPage() {
  const ready = await adminExists().catch(() => true);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
      <div className="flex justify-center">
        <Logo />
      </div>
      {!ready && (
        <Link href="/einrichten" className="card block border-sand bg-sand-soft p-4 text-center font-semibold">
          Erster Start: Hier das Verwaltungskonto einrichten →
        </Link>
      )}
      <div className="card p-6 shadow-sm">
        <h1 className="font-display text-2xl">Willkommen</h1>
        <p className="mt-1 text-muted">
          Melde dich mit dem Benutzernamen und Passwort an, die du von Manon bekommen hast.
        </p>
        <LoginForm />
      </div>
      <p className="text-center text-sm text-muted">Noch keinen Zugang oder Passwort vergessen? Manon hilft dir gern.</p>
    </main>
  );
}
