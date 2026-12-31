// Startet eine echte, lokale Postgres-Datenbank, bildet die Teile von
// Supabase nach, die das Schema braucht (auth.users, auth.uid(), Rollen),
// und spielt die Migration ein.
import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS = path.join(here, "../../supabase/migrations");

const SUPABASE_STUB = `
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  raw_user_meta_data jsonb not null default '{}',
  raw_app_meta_data jsonb not null default '{}'
);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
grant usage on schema public to anon, authenticated;
`;

// Wie Supabase: Tabellen sind grundsätzlich freigegeben, RLS schützt.
const SUPABASE_GRANTS = `
grant all on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
`;

export async function startDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "beritt-pg-"));
  const port = 54000 + Math.floor(Math.random() * 900);
  const server = new EmbeddedPostgres({
    databaseDir: dir,
    user: "postgres",
    password: "postgres",
    port,
    persistent: false,
    onLog: () => {},
    onError: () => {},
  });
  await server.initialise();
  await server.start();
  await server.createDatabase("beritt");
  const config = { host: "localhost", port, user: "postgres", password: "postgres", database: "beritt" };

  const admin = new pg.Client(config);
  await admin.connect();
  await admin.query("set timezone = 'UTC'");
  await admin.query(SUPABASE_STUB);
  for (const f of fs.readdirSync(MIGRATIONS).filter((x) => x.endsWith(".sql")).sort()) {
    await admin.query(fs.readFileSync(path.join(MIGRATIONS, f), "utf8"));
  }
  await admin.query(SUPABASE_GRANTS);

  return {
    config,
    admin,
    async stop() {
      await admin.end();
      await server.stop();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

/** Neue Verbindung, die sich wie ein angemeldeter Supabase-Nutzer verhält. */
export async function connectAs(config, userId) {
  const c = new pg.Client(config);
  await c.connect();
  await c.query("set timezone = 'UTC'");
  if (userId) {
    await c.query("select set_config('request.jwt.claim.sub', $1, false)", [userId]);
    await c.query("set role authenticated");
  } else {
    await c.query("set role anon");
  }
  return c;
}

export async function createUser(admin, email, name, extra = {}, appMeta = {}) {
  const { rows } = await admin.query(
    "insert into auth.users (email, raw_user_meta_data, raw_app_meta_data) values ($1, $2, $3) returning id",
    [email, JSON.stringify({ name, username: email.split("@")[0] }), JSON.stringify(appMeta)],
  );
  const id = rows[0].id;
  const keys = Object.keys(extra);
  if (keys.length) {
    const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(", ");
    await admin.query(`update public.profiles set ${sets} where id = $1`, [id, ...keys.map((k) => extra[k])]);
  }
  return id;
}
