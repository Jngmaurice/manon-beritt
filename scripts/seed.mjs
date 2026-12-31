// Richtet Manon als Admin ein und legt auf Wunsch Beispieldaten an.
//
//   ADMIN_PASSWORD='…' npm run seed            (Benutzer "manon" als Admin, App bleibt leer)
//   ADMIN_PASSWORD='…' DEMO=1 npm run seed     (zusätzlich Beispieldaten)
//
// Einfacher ohne Skript: nach dem Veröffentlichen /einrichten aufrufen.
//
// Braucht NEXT_PUBLIC_SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY (aus .env.local).
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { OWNERS } from "./demo-data.mjs";
import { seedDemo } from "./seed-core.mjs";

const DOMAIN = "benutzer.beritt.app"; // wie in lib/username.ts

for (const file of [".env.local", ".env"]) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminUser = (process.env.ADMIN_USERNAME || "manon").trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;
if (!adminPassword || adminPassword.length < 8) throw new Error("Bitte ADMIN_PASSWORD (mind. 8 Zeichen) angeben.");
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY fehlen (.env.local).");

const sb = createClient(url, key, { auth: { persistSession: false } });

async function ensureUser(username, name, password, appMeta = {}) {
  const email = `${username}@${DOMAIN}`;
  const { data, error } = await sb.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { name, username }, app_metadata: appMeta,
  });
  if (!error) return data.user.id;
  // existiert schon -> suchen (und ggf. Passwort setzen)
  for (let page = 1; page < 50; page++) {
    const { data: list } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    const hit = list?.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) {
      if (password && appMeta.role === "admin") await sb.auth.admin.updateUserById(hit.id, { password });
      return hit.id;
    }
    if (!list || list.users.length < 200) break;
  }
  throw error;
}

const adminId = await ensureUser(adminUser, process.env.ADMIN_NAME || "Manon Theobald", adminPassword, { role: "admin" });
const { error: roleErr } = await sb
  .from("profiles")
  .update({ role: "admin", name: process.env.ADMIN_NAME || "Manon Theobald", color: "#2f5d50" })
  .eq("id", adminId);
if (roleErr) throw roleErr;
console.log(`✓ Benutzer „${adminUser}“ ist Admin.`);

if (process.env.DEMO === "1") {
  const { count } = await sb.from("horses").select("id", { count: "exact", head: true });
  if (count) {
    console.log("Es gibt schon Pferde – Beispieldaten werden nicht noch einmal angelegt.");
  } else {
    const ownerIds = {};
    for (const [i, o] of OWNERS.entries()) {
      const id = await ensureUser(o.key, o.name, `demo-${o.key}-${Math.random().toString(36).slice(2, 10)}`);
      await sb.from("profiles").update({
        name: o.name, color: o.color, can_book: o.can_book, can_cancel: o.can_cancel, sees_names: o.sees_names, sort_order: i,
      }).eq("id", id);
      ownerIds[o.key] = id;
    }
    await seedDemo(
      {
        async insert(table, row) {
          const { data, error } = await sb.from(table).insert(row).select().single();
          if (error) throw new Error(`${table}: ${error.message}`);
          return data;
        },
        async update(table, match, values) {
          const { error } = await sb.from(table).update(values).match(match);
          if (error) throw new Error(`${table}: ${error.message}`);
        },
      },
      { ownerIds, adminId },
    );
    console.log("✓ Beispieldaten angelegt (5 Besitzer, 6 Pferde, freie Zeiten, Buchungen, ein Urlaubstag).");
    console.log("  Die Beispiel-Besitzer haben Zufallspasswörter – vergib bei Bedarf in der App unter Besitzer ein neues.");
  }
}
