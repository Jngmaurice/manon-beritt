-- =====================================================================
-- Push-Mitteilungen: Manon bekommt eine Mitteilung aufs Handy,
-- sobald jemand einen Termin bucht.
-- Nach 0001_init.sql einmal im SQL Editor ausführen.
-- =====================================================================

-- Geräte, die Mitteilungen bekommen möchten (ein Eintrag pro Handy/Browser)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

drop policy if exists push_own_read on public.push_subscriptions;
drop policy if exists push_own_insert on public.push_subscriptions;
drop policy if exists push_own_delete on public.push_subscriptions;
create policy push_own_read on public.push_subscriptions for select to authenticated
  using (user_id = auth.uid());
create policy push_own_insert on public.push_subscriptions for insert to authenticated
  with check (user_id = auth.uid() and is_admin());
create policy push_own_delete on public.push_subscriptions for delete to authenticated
  using (user_id = auth.uid());

-- Schlüssel für den Versand. Nur der Server (Service-Schlüssel) sieht sie:
-- RLS ist an und es gibt keine einzige Policy.
create table if not exists public.app_secrets (
  id int primary key default 1 check (id = 1),
  vapid_public text not null,
  vapid_private text not null,
  created_at timestamptz not null default now()
);
alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from anon, authenticated;

-- Damit jede Buchung höchstens einmal gemeldet wird
alter table public.bookings add column if not exists notified_at timestamptz;
