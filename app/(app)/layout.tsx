import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { ProfileProvider } from "@/components/ProfileContext";
import { AppNav } from "@/components/AppNav";
import { Logo } from "@/components/Logo";
import type { Profile } from "@/lib/types";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", auth.user.id).maybeSingle<Profile>();

  if (!profile || !profile.active) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
        <Logo />
        <div className="card p-6">
          <h1 className="font-display text-2xl">Zugang nicht aktiv</h1>
          <p className="mt-2 text-muted">
            Dein Zugang ist derzeit nicht freigeschaltet. Bitte wende dich an Manon.
          </p>
          <form action="/auth/abmelden" method="post" className="mt-5">
            <button className="btn-secondary w-full">Abmelden</button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <ProfileProvider profile={profile}>
      <AppNav />
      <main className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-4 sm:px-6 md:pb-12">{children}</main>
    </ProfileProvider>
  );
}
