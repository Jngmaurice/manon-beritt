-- =====================================================================
-- Manon Theobald Beritt – Terminplanung
-- Komplettes Datenbankschema für Supabase (Postgres 15+)
-- Einmal im Supabase-Dashboard unter "SQL Editor" ausführen.
-- Alle Zeiten werden als timestamptz (UTC) gespeichert,
-- Kalenderlogik rechnet in Europe/Berlin (inkl. Sommerzeit).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------------

create table public.settings (
  id int primary key default 1 check (id = 1),
  buffer_minutes int not null default 0 check (buffer_minutes between 0 and 120),
  cancel_hours int not null default 24 check (cancel_hours between 0 and 336),
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'besitzer' check (role in ('admin', 'besitzer')),
  name text not null default '',
  -- Anmeldename (klein geschrieben, eindeutig). Login läuft nur über
  -- Benutzername + Passwort; die E-Mail im Hintergrund ist nur technisch.
  username text not null unique check (username ~ '^[a-z0-9._-]{2,40}$'),
  email text,
  color text not null default '#6b8f71' check (color ~ '^#[0-9a-fA-F]{6}$'),
  sort_order int not null default 0,
  active boolean not null default true,
  can_book boolean not null default true,
  can_cancel boolean not null default true,
  sees_names boolean not null default false,
  ical_token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now()
);

create table public.horses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  stable text,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index horses_owner_idx on public.horses (owner_id);

-- Regel für wöchentlich wiederkehrende freie Zeiten (in Ortszeit!)
create table public.availability_series (
  id uuid primary key default gen_random_uuid(),
  weekday int not null check (weekday between 1 and 7), -- 1 = Montag (ISO)
  start_time time not null,
  end_time time not null,
  valid_from date not null,
  valid_until date,
  location text,
  note text,
  created_at timestamptz not null default now(),
  check (end_time > start_time),
  check (valid_until is null or valid_until >= valid_from)
);

-- Konkrete freie Zeitfenster (einzeln oder aus einer Serie erzeugt)
create table public.availability_windows (
  id uuid primary key default gen_random_uuid(),
  series_id uuid references public.availability_series (id) on delete set null,
  day date not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text,
  note text,
  detached boolean not null default false, -- einzeln geändert
  deleted boolean not null default false,  -- einzelner Serientermin gelöscht
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  unique (series_id, day),
  constraint windows_no_overlap
    exclude using gist (tstzrange(starts_at, ends_at) with &&) where (not deleted)
);
create index windows_day_idx on public.availability_windows (day);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  window_id uuid references public.availability_windows (id) on delete set null,
  horse_id uuid not null references public.horses (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  -- Ende + Pufferzeit: dieser Bereich ist für andere gesperrt
  blocked_until timestamptz not null,
  status text not null default 'gebucht' check (status in ('gebucht', 'geritten', 'abgesagt')),
  note text,
  ride_note text,
  cancel_reason text,
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (blocked_until >= ends_at),
  -- Doppelbuchungen schließt die Datenbank selbst aus – auch bei
  -- gleichzeitigen Anfragen. Manon reitet immer nur ein Pferd zur Zeit.
  constraint bookings_no_overlap
    exclude using gist (tstzrange(starts_at, blocked_until) with &&) where (status <> 'abgesagt')
);
create index bookings_starts_idx on public.bookings (starts_at);
create index bookings_owner_idx on public.bookings (owner_id);

create table public.blocked_periods (
  id uuid primary key default gen_random_uuid(),
  from_day date not null,
  to_day date not null,
  kind text not null default 'urlaub' check (kind in ('urlaub', 'krank', 'sonstiges')),
  reason text,
  created_at timestamptz not null default now(),
  check (to_day >= from_day)
);

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  window_id uuid not null references public.availability_windows (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  horse_id uuid not null references public.horses (id) on delete cascade,
  minutes int not null default 60 check (minutes in (30, 45, 60, 90)),
  note text,
  created_at timestamptz not null default now(),
  unique (window_id, owner_id)
);

-- Kleine Ereignistabelle: jede Änderung erzeugt eine Zeile, alle
-- Geräte hören per Realtime zu und laden den Kalender neu.
create table public.calendar_events (
  id bigserial primary key,
  at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Hilfsfunktionen
-- ---------------------------------------------------------------------

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and active);
$$;

create or replace function public.is_active_user() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and active);
$$;

-- Montag der Woche (Berliner Zeit) eines Zeitpunkts
create or replace function public.berlin_week_start(ts timestamptz) returns date
language sql stable as $$
  select date_trunc('week', ts at time zone 'Europe/Berlin')::date;
$$;

-- Berliner Ortszeit -> UTC-Zeitpunkt
create or replace function public.berlin_ts(d date, t time) returns timestamptz
language sql stable as $$
  select (d + t) at time zone 'Europe/Berlin';
$$;

-- Bis hierhin (exklusiv) dürfen Besitzer buchen: aktuelle Woche + 2 Wochen.
-- Die Grenze wandert jeden Montag um 0:00 Uhr Berliner Zeit mit.
create or replace function public.booking_horizon() returns timestamptz
language sql stable as $$
  select berlin_ts(berlin_week_start(now()) + 21, '00:00');
$$;

create or replace function public.touch_calendar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into calendar_events default values;
  return null;
end $$;

create trigger bookings_touch after insert or update or delete on public.bookings
  for each statement execute function public.touch_calendar();
create trigger windows_touch after insert or update or delete on public.availability_windows
  for each statement execute function public.touch_calendar();
create trigger blocks_touch after insert or update or delete on public.blocked_periods
  for each statement execute function public.touch_calendar();
create trigger waitlist_touch after insert or update or delete on public.waitlist
  for each statement execute function public.touch_calendar();
create trigger profiles_touch after update on public.profiles
  for each statement execute function public.touch_calendar();
create trigger settings_touch after update on public.settings
  for each statement execute function public.touch_calendar();

-- Neues Login-Konto -> Profil anlegen.
-- Admin wird nur, wem der Server (Service-Schlüssel) die Rolle in
-- app_metadata mitgibt – das kann kein Nutzer selbst setzen.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  is_admin_user boolean := coalesce(new.raw_app_meta_data ->> 'role', '') = 'admin';
  uname text := lower(coalesce(nullif(new.raw_user_meta_data ->> 'username', ''), split_part(new.email, '@', 1)));
begin
  insert into profiles (id, email, username, name, sort_order, role, color)
  values (
    new.id,
    new.email,
    uname,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), uname),
    coalesce((select max(sort_order) + 1 from profiles), 0),
    case when is_admin_user then 'admin' else 'besitzer' end,
    case when is_admin_user then '#2f5d50' else '#6b8f71' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

-- Gibt es schon einen Admin? (für die einmalige Einrichtung)
create or replace function public.has_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where role = 'admin');
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Supabase setzt app_metadata erst nach dem Anlegen (per UPDATE).
-- Deshalb die Admin-Rolle auch bei späteren Änderungen übernehmen.
create or replace function public.sync_admin_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.raw_app_meta_data ->> 'role', '') = 'admin' then
    update profiles set role = 'admin', color = '#2f5d50' where id = new.id and role <> 'admin';
  end if;
  return new;
end $$;
revoke execute on function public.sync_admin_role() from public, anon, authenticated;

drop trigger if exists on_auth_user_app_meta on auth.users;
create trigger on_auth_user_app_meta after update of raw_app_meta_data on auth.users
  for each row execute function public.sync_admin_role();

-- Fehler mit verständlicher Meldung
create or replace function public._fail(msg text, code text default 'P0001') returns void
language plpgsql as $$
begin
  raise exception using message = msg, errcode = code;
end $$;

-- Wiederkehrende Fenster als konkrete Einträge erzeugen
create or replace function public._materialize(p_until date) returns void
language plpgsql security definer set search_path = public as $$
declare
  s record;
  d date;
  first_day date;
begin
  for s in select * from availability_series loop
    first_day := s.valid_from + ((s.weekday - extract(isodow from s.valid_from)::int + 7) % 7);
    select coalesce(max(day) + 7, first_day) into d from availability_windows where series_id = s.id;
    if d < first_day then d := first_day; end if;
    while d <= least(coalesce(s.valid_until, p_until), p_until) loop
      insert into availability_windows (series_id, day, starts_at, ends_at, location, note)
      values (s.id, d, berlin_ts(d, s.start_time), berlin_ts(d, s.end_time), s.location, s.note)
      on conflict do nothing;
      d := d + 7;
    end loop;
  end loop;
end $$;

-- Prüft, ob [p_start, p_end) gebucht werden darf. Liefert die Fenster-ID.
create or replace function public._check_slot(p_adm boolean, p_start timestamptz, p_end timestamptz)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  w_id uuid;
  local_start timestamp := p_start at time zone 'Europe/Berlin';
begin
  if extract(minute from local_start)::int % 15 <> 0 or extract(second from local_start) <> 0 then
    perform _fail('Die Startzeit muss auf eine Viertelstunde fallen (z. B. 14:00, 14:15).', '22023');
  end if;
  if not p_adm and p_start < now() then
    perform _fail('Dieser Zeitpunkt liegt in der Vergangenheit.', '22023');
  end if;
  if not p_adm and p_end > booking_horizon() then
    perform _fail('So weit im Voraus kann noch nicht gebucht werden (höchstens 2 Wochen).', '22023');
  end if;
  select id into w_id from availability_windows
   where not deleted and starts_at <= p_start and ends_at >= p_end
   limit 1;
  if w_id is null then
    perform _fail('Die gewählte Zeit liegt nicht vollständig in einer freien Zeit von Manon.', '22023');
  end if;
  if exists (
    select 1 from blocked_periods
     where (p_start at time zone 'Europe/Berlin')::date between from_day and to_day
  ) then
    perform _fail('An diesem Tag ist Manon nicht verfügbar.', '22023');
  end if;
  return w_id;
end $$;

create or replace function public._cancel_bookings(p_ids uuid[], p_reason text) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update bookings
     set status = 'abgesagt', cancel_reason = p_reason, cancelled_at = now(),
         cancelled_by = auth.uid(), updated_at = now()
   where id = any (p_ids) and status = 'gebucht';
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public._booking_json(b public.bookings) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', b.id, 'starts_at', b.starts_at, 'ends_at', b.ends_at,
    'owner_name', p.name, 'horse_name', h.name, 'color', p.color
  )
  from profiles p, horses h where p.id = b.owner_id and h.id = b.horse_id;
$$;

-- ---------------------------------------------------------------------
-- Kalender lesen
-- ---------------------------------------------------------------------

create or replace function public.get_calendar(p_from date, p_to date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  prof profiles;
  adm boolean;
begin
  select * into prof from profiles where id = uid;
  if prof.id is null or not prof.active then
    perform _fail('Kein Zugriff.', '42501');
  end if;
  adm := prof.role = 'admin';
  if p_to < p_from or p_to - p_from > 62 then
    perform _fail('Ungültiger Zeitraum.', '22023');
  end if;

  perform _materialize(berlin_week_start(now()) + 27);

  return jsonb_build_object(
    'now', now(),
    'horizon', booking_horizon(),
    'settings', (select jsonb_build_object('buffer_minutes', buffer_minutes, 'cancel_hours', cancel_hours) from settings where id = 1),
    'windows', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', w.id, 'series_id', w.series_id, 'day', w.day,
        'starts_at', w.starts_at, 'ends_at', w.ends_at,
        'location', w.location, 'note', w.note, 'detached', w.detached
      ) order by w.starts_at), '[]'::jsonb)
      from availability_windows w
      where not w.deleted and w.day between p_from and p_to
    ),
    'bookings', (
      select coalesce(jsonb_agg(
        case when adm or b.owner_id = uid or prof.sees_names then
          jsonb_build_object(
            'id', b.id, 'window_id', b.window_id, 'starts_at', b.starts_at, 'ends_at', b.ends_at,
            'blocked_until', b.blocked_until, 'status', b.status,
            'owner_id', b.owner_id, 'owner_name', p.name, 'color', p.color,
            'horse_id', b.horse_id, 'horse_name', h.name,
            'mine', b.owner_id = uid, 'masked', false,
            'note', case when adm or b.owner_id = uid then b.note end,
            'ride_note', case when adm or b.owner_id = uid then b.ride_note end
          )
        else
          jsonb_build_object(
            'id', null, 'window_id', b.window_id, 'starts_at', b.starts_at, 'ends_at', b.ends_at,
            'blocked_until', b.blocked_until, 'status', b.status,
            'mine', false, 'masked', true
          )
        end order by b.starts_at), '[]'::jsonb)
      from bookings b
      join profiles p on p.id = b.owner_id
      join horses h on h.id = b.horse_id
      where b.status <> 'abgesagt'
        and b.starts_at >= berlin_ts(p_from, '00:00')
        and b.starts_at < berlin_ts(p_to + 1, '00:00')
    ),
    'blocks', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', bp.id, 'from_day', bp.from_day, 'to_day', bp.to_day, 'kind', bp.kind,
        'reason', case when adm then bp.reason end
      ) order by bp.from_day), '[]'::jsonb)
      from blocked_periods bp
      where bp.to_day >= p_from and bp.from_day <= p_to
    ),
    'waitlist', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', wl.id, 'window_id', wl.window_id, 'owner_id', wl.owner_id,
        'owner_name', p.name, 'horse_name', h.name, 'minutes', wl.minutes,
        'mine', wl.owner_id = uid
      ) order by wl.created_at), '[]'::jsonb)
      from waitlist wl
      join availability_windows w on w.id = wl.window_id
      join profiles p on p.id = wl.owner_id
      join horses h on h.id = wl.horse_id
      where w.day between p_from and p_to and (adm or wl.owner_id = uid)
    )
  );
end $$;

-- ---------------------------------------------------------------------
-- Buchen, ändern, absagen
-- ---------------------------------------------------------------------

create or replace function public.book(
  p_horse_id uuid, p_starts_at timestamptz, p_minutes int, p_note text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  prof profiles;
  h horses;
  adm boolean;
  v_end timestamptz;
  w_id uuid;
  buf int;
  new_id uuid;
begin
  select * into prof from profiles where id = uid;
  if prof.id is null or not prof.active then perform _fail('Kein Zugriff.', '42501'); end if;
  adm := prof.role = 'admin';
  if not adm and not prof.can_book then
    perform _fail('Du kannst den Kalender nur ansehen, aber nicht buchen.', '42501');
  end if;
  if p_minutes is null or p_minutes not in (30, 45, 60, 90) then
    perform _fail('Bitte wähle 30, 45, 60 oder 90 Minuten.', '22023');
  end if;

  select * into h from horses where id = p_horse_id and active;
  if h.id is null or (not adm and h.owner_id <> uid) then
    perform _fail('Dieses Pferd kannst du nicht buchen.', '42501');
  end if;
  if not exists (select 1 from profiles where id = h.owner_id and active) then
    perform _fail('Der Besitzer dieses Pferdes ist deaktiviert.', '22023');
  end if;

  v_end := p_starts_at + make_interval(mins => p_minutes);
  w_id := _check_slot(adm, p_starts_at, v_end);
  select buffer_minutes into buf from settings where id = 1;

  begin
    insert into bookings (window_id, horse_id, owner_id, starts_at, ends_at, blocked_until, note, created_by)
    values (w_id, h.id, h.owner_id, p_starts_at, v_end, v_end + make_interval(mins => buf),
            nullif(trim(p_note), ''), uid)
    returning id into new_id;
  exception when exclusion_violation then
    perform _fail('Diese Zeit ist leider schon belegt (inklusive Pufferzeit). Bitte wähle eine andere.', '23P01');
  end;

  delete from waitlist where window_id = w_id and owner_id = h.owner_id;
  return new_id;
end $$;

create or replace function public.update_booking(
  p_id uuid, p_starts_at timestamptz, p_minutes int, p_horse_id uuid default null, p_note text default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  prof profiles;
  adm boolean;
  b bookings;
  h horses;
  v_end timestamptz;
  w_id uuid;
  buf int;
  cancel_h int;
begin
  select * into prof from profiles where id = uid;
  if prof.id is null or not prof.active then perform _fail('Kein Zugriff.', '42501'); end if;
  adm := prof.role = 'admin';

  select * into b from bookings where id = p_id for update;
  if b.id is null or (not adm and b.owner_id <> uid) then
    perform _fail('Diese Buchung kannst du nicht ändern.', '42501');
  end if;
  if b.status <> 'gebucht' then perform _fail('Diese Buchung kann nicht mehr geändert werden.', '22023'); end if;

  if not adm then
    if not prof.can_book then perform _fail('Du kannst den Kalender nur ansehen.', '42501'); end if;
    select cancel_hours into cancel_h from settings where id = 1;
    if now() > b.starts_at - make_interval(hours => cancel_h) then
      perform _fail(format('Änderungen sind nur bis %s Stunden vor dem Termin möglich. Bitte melde dich direkt bei Manon.', cancel_h), '22023');
    end if;
  end if;

  if p_minutes is null or p_minutes not in (30, 45, 60, 90) then
    perform _fail('Bitte wähle 30, 45, 60 oder 90 Minuten.', '22023');
  end if;

  select * into h from horses where id = coalesce(p_horse_id, b.horse_id) and active;
  if h.id is null or (not adm and h.owner_id <> uid) or (h.owner_id <> b.owner_id and not adm) then
    perform _fail('Dieses Pferd kannst du nicht wählen.', '42501');
  end if;

  v_end := p_starts_at + make_interval(mins => p_minutes);
  w_id := _check_slot(adm, p_starts_at, v_end);
  select buffer_minutes into buf from settings where id = 1;

  begin
    update bookings
       set starts_at = p_starts_at, ends_at = v_end,
           blocked_until = v_end + make_interval(mins => buf),
           window_id = w_id, horse_id = h.id, owner_id = h.owner_id,
           note = nullif(trim(p_note), ''), updated_at = now()
     where id = p_id;
  exception when exclusion_violation then
    perform _fail('Diese Zeit ist leider schon belegt (inklusive Pufferzeit). Bitte wähle eine andere.', '23P01');
  end;
end $$;

create or replace function public.cancel_booking(p_id uuid, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  prof profiles;
  b bookings;
  cancel_h int;
begin
  select * into prof from profiles where id = uid;
  if prof.id is null or not prof.active then perform _fail('Kein Zugriff.', '42501'); end if;
  select * into b from bookings where id = p_id for update;
  if b.id is null or (prof.role <> 'admin' and b.owner_id <> uid) then
    perform _fail('Diese Buchung kannst du nicht absagen.', '42501');
  end if;
  if b.status <> 'gebucht' then perform _fail('Diese Buchung ist nicht mehr aktiv.', '22023'); end if;

  if prof.role <> 'admin' then
    if not prof.can_cancel then
      perform _fail('Du kannst Termine nicht selbst absagen. Bitte melde dich bei Manon.', '42501');
    end if;
    select cancel_hours into cancel_h from settings where id = 1;
    if now() > b.starts_at - make_interval(hours => cancel_h) then
      perform _fail(format('Absagen ist nur bis %s Stunden vor dem Termin möglich. Bitte melde dich direkt bei Manon.', cancel_h), '22023');
    end if;
  end if;

  perform _cancel_bookings(array[p_id],
    coalesce(nullif(trim(p_reason), ''), case when prof.role = 'admin' then 'Von Manon abgesagt' else 'Vom Besitzer abgesagt' end));
end $$;

create or replace function public.mark_ridden(p_id uuid, p_ridden boolean, p_ride_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then perform _fail('Nur Manon kann Ritte bestätigen.', '42501'); end if;
  update bookings
     set status = case when p_ridden then 'geritten' else 'gebucht' end,
         ride_note = nullif(trim(p_ride_note), ''), updated_at = now()
   where id = p_id and status in ('gebucht', 'geritten');
  if not found then perform _fail('Buchung nicht gefunden.', '22023'); end if;
end $$;

-- ---------------------------------------------------------------------
-- Freie Zeiten verwalten (nur Admin)
-- ---------------------------------------------------------------------

-- Welche aktiven Buchungen wären betroffen, wenn das Fenster auf
-- [p_starts, p_ends) geändert (oder bei NULL gelöscht) würde?
create or replace function public.window_affected(p_id uuid, p_starts timestamptz default null, p_ends timestamptz default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare w availability_windows;
begin
  if not is_admin() then perform _fail('Kein Zugriff.', '42501'); end if;
  select * into w from availability_windows where id = p_id;
  return (
    select coalesce(jsonb_agg(_booking_json(b) order by b.starts_at), '[]'::jsonb)
    from bookings b
    where b.status = 'gebucht'
      and b.starts_at < w.ends_at and b.ends_at > w.starts_at
      and (p_starts is null or b.starts_at < p_starts or b.ends_at > p_ends)
  );
end $$;

create or replace function public.save_window(
  p_id uuid, p_day date, p_start time, p_end time,
  p_location text default null, p_note text default null, p_force boolean default false
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_start timestamptz := berlin_ts(p_day, p_start);
  v_end timestamptz := berlin_ts(p_day, p_end);
  affected jsonb;
  new_id uuid;
begin
  if not is_admin() then perform _fail('Kein Zugriff.', '42501'); end if;
  if p_end <= p_start then perform _fail('Das Ende muss nach dem Beginn liegen.', '22023'); end if;

  begin
    if p_id is null then
      insert into availability_windows (day, starts_at, ends_at, location, note)
      values (p_day, v_start, v_end, nullif(trim(p_location), ''), nullif(trim(p_note), ''))
      returning id into new_id;
    else
      affected := window_affected(p_id, v_start, v_end);
      if jsonb_array_length(affected) > 0 and not p_force then
        perform _fail('Betroffene Buchungen vorhanden – bitte bestätigen.', 'P0002');
      end if;
      perform _cancel_bookings(
        array(select (x ->> 'id')::uuid from jsonb_array_elements(affected) x),
        'Manons freie Zeit wurde geändert');
      update availability_windows
         set day = p_day, starts_at = v_start, ends_at = v_end,
             location = nullif(trim(p_location), ''), note = nullif(trim(p_note), ''),
             detached = series_id is not null
       where id = p_id
       returning id into new_id;
      -- Wird ein Serientermin auf einen anderen Tag verschoben, bleibt
      -- der ursprüngliche Tag über (series_id, day) belegt -> kein Duplikat.
    end if;
  exception when exclusion_violation then
    perform _fail('Diese Zeit überschneidet sich mit einer anderen freien Zeit.', '23P01');
  end;
  return new_id;
end $$;

create or replace function public.delete_window(p_id uuid, p_force boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare affected jsonb;
begin
  if not is_admin() then perform _fail('Kein Zugriff.', '42501'); end if;
  affected := window_affected(p_id, null, null);
  if jsonb_array_length(affected) > 0 and not p_force then
    perform _fail('Betroffene Buchungen vorhanden – bitte bestätigen.', 'P0002');
  end if;
  perform _cancel_bookings(
    array(select (x ->> 'id')::uuid from jsonb_array_elements(affected) x),
    'Manons freie Zeit wurde gestrichen');
  delete from waitlist where window_id = p_id;
  update availability_windows set deleted = true where id = p_id and series_id is not null;
  delete from availability_windows where id = p_id and series_id is null;
end $$;

create or replace function public.create_series(
  p_weekday int, p_start time, p_end time, p_from date, p_until date default null,
  p_location text default null, p_note text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if not is_admin() then perform _fail('Kein Zugriff.', '42501'); end if;
  if p_end <= p_start then perform _fail('Das Ende muss nach dem Beginn liegen.', '22023'); end if;
  insert into availability_series (weekday, start_time, end_time, valid_from, valid_until, location, note)
  values (p_weekday, p_start, p_end, p_from, p_until, nullif(trim(p_location), ''), nullif(trim(p_note), ''))
  returning id into new_id;
  perform _materialize(berlin_week_start(now()) + 27);
  return new_id;
end $$;

-- Betroffene Buchungen, wenn eine Serie nach p_last_day endet
create or replace function public.series_affected(p_id uuid, p_last_day date) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then perform _fail('Kein Zugriff.', '42501'); end if;
  return (
    select coalesce(jsonb_agg(_booking_json(b) order by b.starts_at), '[]'::jsonb)
    from bookings b join availability_windows w on w.id = b.window_id
    where w.series_id = p_id and w.day > p_last_day and b.status = 'gebucht'
  );
end $$;

-- Serie beenden: letzter Tag p_last_day (NULL = Serie ganz löschen, ab heute)
create or replace function public.end_series(p_id uuid, p_last_day date, p_force boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare
  last_day date := coalesce(p_last_day, (now() at time zone 'Europe/Berlin')::date - 1);
  affected jsonb;
begin
  if not is_admin() then perform _fail('Kein Zugriff.', '42501'); end if;
  affected := series_affected(p_id, last_day);
  if jsonb_array_length(affected) > 0 and not p_force then
    perform _fail('Betroffene Buchungen vorhanden – bitte bestätigen.', 'P0002');
  end if;
  perform _cancel_bookings(
    array(select (x ->> 'id')::uuid from jsonb_array_elements(affected) x),
    'Manons wiederkehrende freie Zeit wurde beendet');
  delete from availability_windows where series_id = p_id and day > last_day;
  if p_last_day is null then
    delete from availability_series where id = p_id;
  else
    update availability_series
       set valid_until = greatest(last_day, valid_from)
     where id = p_id;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Urlaub / Krankheit
-- ---------------------------------------------------------------------

create or replace function public.block_affected(p_from date, p_to date) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then perform _fail('Kein Zugriff.', '42501'); end if;
  return (
    select coalesce(jsonb_agg(_booking_json(b) order by b.starts_at), '[]'::jsonb)
    from bookings b
    where b.status = 'gebucht'
      and (b.starts_at at time zone 'Europe/Berlin')::date between p_from and p_to
  );
end $$;

create or replace function public.add_block(
  p_from date, p_to date, p_kind text, p_reason text default null, p_force boolean default false
) returns uuid
language plpgsql security definer set search_path = public as $$
declare affected jsonb; new_id uuid;
begin
  if not is_admin() then perform _fail('Kein Zugriff.', '42501'); end if;
  if p_to < p_from then perform _fail('Das Enddatum liegt vor dem Startdatum.', '22023'); end if;
  affected := block_affected(p_from, p_to);
  if jsonb_array_length(affected) > 0 and not p_force then
    perform _fail('Betroffene Buchungen vorhanden – bitte bestätigen.', 'P0002');
  end if;
  perform _cancel_bookings(
    array(select (x ->> 'id')::uuid from jsonb_array_elements(affected) x),
    case p_kind when 'krank' then 'Manon ist leider krank' when 'urlaub' then 'Manon ist im Urlaub' else 'Manon ist nicht verfügbar' end);
  insert into blocked_periods (from_day, to_day, kind, reason)
  values (p_from, p_to, coalesce(p_kind, 'sonstiges'), nullif(trim(p_reason), ''))
  returning id into new_id;
  return new_id;
end $$;

-- ---------------------------------------------------------------------
-- Verwaltung & Auswertung
-- ---------------------------------------------------------------------

create or replace function public.reorder_owners(p_ids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then perform _fail('Kein Zugriff.', '42501'); end if;
  update profiles p set sort_order = x.ord - 1
    from unnest(p_ids) with ordinality as x(id, ord)
   where p.id = x.id;
end $$;

create or replace function public.month_stats(p_month date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m_start date := date_trunc('month', p_month)::date;
begin
  if not is_admin() then perform _fail('Kein Zugriff.', '42501'); end if;
  return (
    select coalesce(jsonb_agg(to_jsonb(t) order by t.sort_order, t.owner_name, t.horse_name), '[]'::jsonb)
    from (
      select p.id as owner_id, p.name as owner_name, p.color, p.sort_order,
             h.id as horse_id, h.name as horse_name,
             count(*) filter (where b.status = 'geritten') as geritten,
             count(*) filter (where b.status = 'gebucht') as offen,
             count(*) filter (where b.status = 'abgesagt') as abgesagt,
             coalesce(sum(extract(epoch from b.ends_at - b.starts_at) / 60) filter (where b.status = 'geritten'), 0)::int as minuten
        from bookings b
        join horses h on h.id = b.horse_id
        join profiles p on p.id = b.owner_id
       where b.starts_at >= berlin_ts(m_start, '00:00')
         and b.starts_at < berlin_ts((m_start + interval '1 month')::date, '00:00')
       group by p.id, h.id
    ) t
  );
end $$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------

alter table public.settings enable row level security;
alter table public.profiles enable row level security;
alter table public.horses enable row level security;
alter table public.availability_series enable row level security;
alter table public.availability_windows enable row level security;
alter table public.bookings enable row level security;
alter table public.blocked_periods enable row level security;
alter table public.waitlist enable row level security;
alter table public.calendar_events enable row level security;

-- Einstellungen: alle angemeldeten lesen, nur Admin ändert
create policy settings_read on public.settings for select to authenticated using (is_active_user());
create policy settings_admin on public.settings for update to authenticated using (is_admin()) with check (is_admin());

-- Profile: jeder sieht sich selbst, Admin sieht und ändert alle
create policy profiles_self on public.profiles for select to authenticated using (id = auth.uid() or is_admin());
create policy profiles_admin_update on public.profiles for update to authenticated using (is_admin()) with check (is_admin());

-- Pferde: Besitzer sehen eigene, Admin verwaltet alle
create policy horses_read on public.horses for select to authenticated
  using (is_admin() or (owner_id = auth.uid() and is_active_user()));
create policy horses_admin_ins on public.horses for insert to authenticated with check (is_admin());
create policy horses_admin_upd on public.horses for update to authenticated using (is_admin()) with check (is_admin());
create policy horses_admin_del on public.horses for delete to authenticated using (is_admin());

-- Freie Zeiten & Sperren: alle lesen, schreiben nur über Funktionen
create policy series_read on public.availability_series for select to authenticated using (is_active_user());
create policy windows_read on public.availability_windows for select to authenticated using (is_active_user());
create policy blocks_read on public.blocked_periods for select to authenticated using (is_active_user());
create policy blocks_admin_del on public.blocked_periods for delete to authenticated using (is_admin());

-- Buchungen: Besitzer sehen nur eigene (fremde nur über get_calendar,
-- dort ggf. ohne Namen). Schreiben nur über die Funktionen oben.
create policy bookings_read on public.bookings for select to authenticated
  using (is_admin() or (owner_id = auth.uid() and is_active_user()));

-- Warteliste: eigene Einträge verwalten
create policy waitlist_read on public.waitlist for select to authenticated
  using (is_admin() or owner_id = auth.uid());
create policy waitlist_insert on public.waitlist for insert to authenticated
  with check (
    is_active_user() and owner_id = auth.uid()
    and exists (select 1 from horses h where h.id = horse_id and h.owner_id = auth.uid() and h.active)
    and exists (select 1 from profiles p where p.id = auth.uid() and p.can_book)
  );
create policy waitlist_delete on public.waitlist for delete to authenticated
  using (is_admin() or owner_id = auth.uid());

create policy events_read on public.calendar_events for select to authenticated using (true);

-- Funktionsrechte: niemand außer angemeldeten Nutzern darf Funktionen
-- aufrufen; interne Hilfsfunktionen (Name beginnt mit "_") gar keiner.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig, p.proname from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
  loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    if f.proname not like '\_%' and f.proname not in ('handle_new_user', 'touch_calendar', 'sync_admin_role') then
      execute format('grant execute on function %s to authenticated', f.sig);
    else
      execute format('revoke execute on function %s from authenticated', f.sig);
    end if;
  end loop;
end $$;

-- Live-Updates aktivieren (nur in Supabase vorhanden)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.calendar_events;
  end if;
end $$;
