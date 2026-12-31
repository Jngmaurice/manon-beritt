import { Logo } from "@/components/Logo";

export const metadata = { title: "Offline" };

export default function Offline() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div className="card p-6">
        <h1 className="font-display text-2xl">Keine Verbindung</h1>
        <p className="mt-2 text-muted">
          Der Kalender braucht Internet, damit du immer die aktuellen Termine siehst. Bitte prüfe deine Verbindung.
        </p>
        <a href="/kalender" className="btn-primary mt-5 w-full">Erneut versuchen</a>
      </div>
    </main>
  );
}
