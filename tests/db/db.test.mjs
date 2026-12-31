// Datenbanktests: Doppelbuchungen, Berechtigungen, Wochenwechsel, Sommerzeit.
// Start: npm run test:db
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startDb, connectAs, createUser } from "./harness.mjs";

let db, cfg, su;
const ids = {};
const clients = [];

async function as(userId) {
  const c = await connectAs(cfg, userId);
  clients.push(c);
  return c;
}

/** Erwartet einen Fehler mit bestimmtem SQLSTATE und liefert die Meldung. */
async function rejects(promise, code) {
  try {
    await promise;
  } catch (e) {
    if (code) assert.equal(e.code, code, `erwartet ${code}, bekommen ${e.code}: ${e.message}`);
    return e.message;
  }
  assert.fail(`Fehler ${code ?? ""} erwartet, aber Aufruf war erfolgreich`);
}

// Berliner Ortszeit -> ISO-UTC (für Testdaten)
async function berlin(day, time) {
  const { rows } = await su.query("select public.berlin_ts($1::date, $2::time) as t", [day, time]);
  return rows[0].t.toISOString();
}

function berlinToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(new Date());
}
function addDays(day, n) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function mondayOf(day) {
  const d = new Date(day + "T12:00:00Z");
  return addDays(day, -((d.getUTCDay() + 6) % 7));
}

// Relative Testtage, damit die Tests an jedem Datum laufen
const today = berlinToday();
const nextWeekTue = addDays(mondayOf(today), 8); // Dienstag nächste Woche
const tooFarTue = addDays(mondayOf(today), 22); // Dienstag in 3 Wochen (außerhalb)
const tomorrow = addDays(today, 1);
const yesterday = addDays(today, -1);

before(async () => {
  db = await startDb();
  cfg = db.config;
  su = db.admin;

  ids.manon = await createUser(su, "manon@example.com", "Manon", { role: "admin", color: "#2f5d50" });
  ids.anna = await createUser(su, "anna@example.com", "Anna", { color: "#b5835a" });
  ids.ben = await createUser(su, "ben@example.com", "Ben", { color: "#7a9cc6", sees_names: true });
  ids.clara = await createUser(su, "clara@example.com", "Clara", { can_book: false });
  ids.dora = await createUser(su, "dora@example.com", "Dora", { can_cancel: false });

  const horse = async (owner, name) =>
    (await su.query("insert into horses (owner_id, name) values ($1, $2) returning id", [owner, name])).rows[0].id;
  ids.annaHorse = await horse(ids.anna, "Luna");
  ids.benHorse = await horse(ids.ben, "Fritz");
  ids.claraHorse = await horse(ids.clara, "Paul");
  ids.doraHorse = await horse(ids.dora, "Kira");

  await su.query("update settings set buffer_minutes = 15");

  const manon = await as(ids.manon);
  const win = async (day, from, to) =>
    (await manon.query("select save_window(null, $1, $2, $3, 'Reithalle', null) as id", [day, from, to])).rows[0].id;
  ids.winNext = await win(nextWeekTue, "14:00", "18:00");
  ids.winTooFar = await win(tooFarTue, "14:00", "18:00");
  ids.winTomorrow = await win(tomorrow, "08:00", "23:00");
  ids.winYesterday = await win(yesterday, "10:00", "12:00");
});

after(async () => {
  for (const c of clients) await c.end().catch(() => {});
  await db?.stop();
});

const book = (c, horse, start, minutes = 60) =>
  c.query("select book($1, $2, $3, 'Test') as id", [horse, start, minutes]).then((r) => r.rows[0].id);

// ---------------------------------------------------------------------
test("Doppelbuchung: 12 gleichzeitige Anfragen -> genau eine Buchung", async () => {
  const start = await berlin(nextWeekTue, "14:00");
  const conns = [];
  for (let i = 0; i < 12; i++) conns.push(await as(i % 2 ? ids.anna : ids.ben));
  const results = await Promise.allSettled(
    conns.map((c, i) => book(c, i % 2 ? ids.annaHorse : ids.benHorse, start)),
  );
  const ok = results.filter((r) => r.status === "fulfilled");
  const failed = results.filter((r) => r.status === "rejected");
  assert.equal(ok.length, 1, "genau eine Buchung darf durchgehen");
  assert.equal(failed.length, 11);
  for (const f of failed) assert.equal(f.reason.code, "23P01");
  const { rows } = await su.query("select count(*)::int as n from bookings where status <> 'abgesagt' and starts_at = $1", [start]);
  assert.equal(rows[0].n, 1);
  await su.query("delete from bookings");
});

test("Doppelbuchung: offene Transaktion blockiert die zweite, nach Commit wird sie abgelehnt", async () => {
  const start = await berlin(nextWeekTue, "15:00");
  const a = await as(ids.anna);
  const b = await as(ids.ben);
  await a.query("begin");
  await book(a, ids.annaHorse, start);
  await b.query("begin");
  let settled = false;
  const second = book(b, ids.benHorse, start, 30).finally(() => (settled = true));
  second.catch(() => {});
  await new Promise((r) => setTimeout(r, 400));
  assert.equal(settled, false, "zweite Buchung muss warten, solange die erste offen ist");
  await a.query("commit");
  await rejects(second, "23P01");
  await b.query("rollback");
  await su.query("delete from bookings");
});

test("Pufferzeit wird zwischen Terminen eingehalten", async () => {
  const anna = await as(ids.anna);
  const ben = await as(ids.ben);
  await book(anna, ids.annaHorse, await berlin(nextWeekTue, "14:00")); // bis 15:00 (+15 Puffer)
  await rejects(book(ben, ids.benHorse, await berlin(nextWeekTue, "15:00")), "23P01");
  const okId = await book(ben, ids.benHorse, await berlin(nextWeekTue, "15:15"));
  assert.ok(okId);
  // Termin direkt davor, der in den Puffer hineinragt
  await rejects(book(ben, ids.benHorse, await berlin(nextWeekTue, "13:30"), 30), "22023"); // vor Fensterbeginn
  await su.query("delete from bookings");
});

test("Buchung nur in freien Zeiten, auf Viertelstunden, nicht in der Vergangenheit, max. 2 Wochen", async () => {
  const anna = await as(ids.anna);
  const manon = await as(ids.manon);
  const m1 = await rejects(book(anna, ids.annaHorse, await berlin(nextWeekTue, "17:30"), 60), "22023");
  assert.match(m1, /nicht vollständig/);
  const m2 = await rejects(book(anna, ids.annaHorse, await berlin(nextWeekTue, "14:10"), 30), "22023");
  assert.match(m2, /Viertelstunde/);
  await rejects(book(anna, ids.annaHorse, await berlin(nextWeekTue, "14:00"), 50), "22023");
  const m3 = await rejects(book(anna, ids.annaHorse, await berlin(yesterday, "10:00"), 60), "22023");
  assert.match(m3, /Vergangenheit/);
  const m4 = await rejects(book(anna, ids.annaHorse, await berlin(tooFarTue, "14:00"), 60), "22023");
  assert.match(m4, /Voraus/);
  // Manon darf nachtragen und weiter vorausplanen
  assert.ok(await book(manon, ids.annaHorse, await berlin(yesterday, "10:00"), 60));
  assert.ok(await book(manon, ids.benHorse, await berlin(tooFarTue, "14:00"), 60));
  await su.query("delete from bookings");
});

test("Berechtigungen: fremde Pferde, nur ansehen, direkte Tabellenzugriffe", async () => {
  const anna = await as(ids.anna);
  const clara = await as(ids.clara);
  const start = await berlin(nextWeekTue, "16:00");

  await rejects(book(anna, ids.benHorse, start), "42501"); // fremdes Pferd
  const m = await rejects(book(clara, ids.claraHorse, start), "42501"); // nur ansehen
  assert.match(m, /nur ansehen/);

  // Direktes Einfügen an den Funktionen vorbei wird durch RLS verhindert
  await rejects(
    anna.query(
      "insert into bookings (horse_id, owner_id, starts_at, ends_at, blocked_until) values ($1, $2, $3, $3::timestamptz + interval '1 hour', $3::timestamptz + interval '1 hour')",
      [ids.annaHorse, ids.anna, start],
    ),
    "42501",
  );

  // Rolle selbst hochstufen geht nicht
  const upd = await anna.query("update profiles set role = 'admin' where id = $1", [ids.anna]);
  assert.equal(upd.rowCount, 0);
  const { rows: me } = await su.query("select role from profiles where id = $1", [ids.anna]);
  assert.equal(me[0].role, "besitzer");

  // Admin-Funktionen sind gesperrt
  await rejects(anna.query("select save_window(null, $1, '08:00', '09:00')", [nextWeekTue]), "42501");
  await rejects(anna.query("select add_block($1, $1, 'urlaub')", [nextWeekTue]), "42501");
  await rejects(anna.query("select month_stats(current_date)"), "42501");
  // Interne Funktionen sind gar nicht aufrufbar
  await rejects(anna.query("select _materialize('2030-01-01')"), "42501");

  // Nicht angemeldet: nichts
  const anon = await as(null);
  await rejects(anon.query("select get_calendar(current_date, current_date + 6)"), "42501");
  const { rows: anonRows } = await anon.query("select * from bookings");
  assert.equal(anonRows.length, 0);
});

test("Sichtbarkeit: fremde Buchungen nur als 'belegt' bzw. mit Namen", async () => {
  const anna = await as(ids.anna);
  const ben = await as(ids.ben);
  await book(anna, ids.annaHorse, await berlin(nextWeekTue, "14:00"));
  await book(ben, ids.benHorse, await berlin(nextWeekTue, "16:00"));

  // Tabelle direkt: nur eigene
  const { rows: annaOwn } = await anna.query("select owner_id from bookings");
  assert.deepEqual(annaOwn.map((r) => r.owner_id), [ids.anna]);
  const { rows: horses } = await anna.query("select name from horses");
  assert.deepEqual(horses.map((h) => h.name), ["Luna"]);
  const { rows: profs } = await anna.query("select id from profiles");
  assert.deepEqual(profs.map((p) => p.id), [ids.anna]);

  const cal = async (c) =>
    (await c.query("select get_calendar($1::date, $1::date) as c", [nextWeekTue])).rows[0].c.bookings;

  const forAnna = await cal(anna);
  const bensForAnna = forAnna.find((b) => !b.mine);
  assert.equal(bensForAnna.masked, true);
  assert.equal(bensForAnna.owner_name, undefined);
  assert.equal(bensForAnna.horse_name, undefined);
  assert.equal(bensForAnna.id, null);

  const forBen = await cal(ben);
  const annasForBen = forBen.find((b) => !b.mine);
  assert.equal(annasForBen.owner_name, "Anna");
  assert.equal(annasForBen.note, null, "Notizen anderer bleiben privat");
  await su.query("delete from bookings");
});

test("Absagen: nur eigene, nur mit Recht, nur vor Ablauf der Frist", async () => {
  const anna = await as(ids.anna);
  const ben = await as(ids.ben);
  const dora = await as(ids.dora);
  const manon = await as(ids.manon);

  const far = await book(anna, ids.annaHorse, await berlin(nextWeekTue, "14:00"));
  await rejects(ben.query("select cancel_booking($1)", [far]), "42501"); // fremde Buchung
  await anna.query("select cancel_booking($1)", [far]);
  const { rows } = await su.query("select status, cancel_reason from bookings where id = $1", [far]);
  assert.equal(rows[0].status, "abgesagt");

  const doraB = await book(dora, ids.doraHorse, await berlin(nextWeekTue, "16:00"));
  await rejects(dora.query("select cancel_booking($1)", [doraB]), "42501"); // kein Absagerecht

  // Termin in weniger als 24 h: Frist abgelaufen (Termin 'jetzt + 2 h' gerundet)
  const { rows: soon } = await su.query(
    "select date_trunc('hour', now()) + interval '2 hour' as t",
  );
  const soonStart = soon[0].t.toISOString();
  // Fenster dafür sicherstellen (heute/morgen können sich überschneiden)
  await su.query(
    "insert into availability_windows (day, starts_at, ends_at) values ((($1::timestamptz) at time zone 'Europe/Berlin')::date, $1::timestamptz - interval '1 hour', $1::timestamptz + interval '2 hour') on conflict do nothing",
    [soonStart],
  );
  let soonId;
  try {
    soonId = await book(anna, ids.annaHorse, soonStart);
  } catch (e) {
    // Falls das Fenster wegen Überschneidung mit "morgen" nicht angelegt wurde
    soonId = await book(manon, ids.annaHorse, soonStart);
  }
  const msg = await rejects(anna.query("select cancel_booking($1)", [soonId]), "22023");
  assert.match(msg, /24 Stunden/);
  await rejects(anna.query("select update_booking($1, $2, 30)", [soonId, soonStart]), "22023");
  await manon.query("select cancel_booking($1, 'Pferd lahmt')", [soonId]); // Manon darf immer
  await su.query("delete from bookings");
});

test("Ändern einer Buchung prüft wieder auf Überschneidung", async () => {
  const anna = await as(ids.anna);
  const ben = await as(ids.ben);
  const a = await book(anna, ids.annaHorse, await berlin(nextWeekTue, "14:00"));
  await book(ben, ids.benHorse, await berlin(nextWeekTue, "16:00"));
  await rejects(anna.query("select update_booking($1, $2, 60)", [a, await berlin(nextWeekTue, "15:30")]), "23P01");
  await anna.query("select update_booking($1, $2, 45)", [a, await berlin(nextWeekTue, "14:30")]);
  const { rows } = await su.query("select ends_at from bookings where id = $1", [a]);
  assert.equal(rows[0].ends_at.toISOString(), await berlin(nextWeekTue, "15:15"));
  await su.query("delete from bookings");
});

test("Fenster kürzen/löschen: erst Warnung mit Betroffenen, dann Absage", async () => {
  const anna = await as(ids.anna);
  const manon = await as(ids.manon);
  await book(anna, ids.annaHorse, await berlin(nextWeekTue, "17:00"));
  const { rows } = await manon.query("select window_affected($1, $2, $3) as a", [
    ids.winNext, await berlin(nextWeekTue, "14:00"), await berlin(nextWeekTue, "16:00"),
  ]);
  assert.equal(rows[0].a.length, 1);
  assert.equal(rows[0].a[0].owner_name, "Anna");
  assert.equal(rows[0].a[0].horse_name, "Luna");

  await rejects(manon.query("select save_window($1, $2, '14:00', '16:00')", [ids.winNext, nextWeekTue]), "P0002");
  await manon.query("select save_window($1, $2, '14:00', '16:00', null, null, true)", [ids.winNext, nextWeekTue]);
  const { rows: b } = await su.query("select status, cancel_reason from bookings");
  assert.equal(b[0].status, "abgesagt");
  assert.match(b[0].cancel_reason, /geändert/);
  await manon.query("select save_window($1, $2, '14:00', '18:00')", [ids.winNext, nextWeekTue]);
  await su.query("delete from bookings");
});

test("Urlaub/Krankheit sperrt Tage und sagt Buchungen ab", async () => {
  const anna = await as(ids.anna);
  const manon = await as(ids.manon);
  await book(anna, ids.annaHorse, await berlin(nextWeekTue, "14:00"));
  const { rows } = await manon.query("select block_affected($1, $1) as a", [nextWeekTue]);
  assert.equal(rows[0].a.length, 1);
  await rejects(manon.query("select add_block($1, $1, 'krank')", [nextWeekTue]), "P0002");
  const { rows: blk } = await manon.query("select add_block($1, $1, 'krank', null, true) as id", [nextWeekTue]);
  const { rows: b } = await su.query("select status, cancel_reason from bookings");
  assert.equal(b[0].status, "abgesagt");
  assert.match(b[0].cancel_reason, /krank/);
  const m = await rejects(book(anna, ids.annaHorse, await berlin(nextWeekTue, "16:00")), "22023");
  assert.match(m, /nicht verfügbar/);
  await manon.query("delete from blocked_periods where id = $1", [blk[0].id]);
  await su.query("delete from bookings");
});

test("Sommerzeit: wiederkehrende Fenster bleiben in Ortszeit gleich", async () => {
  // Frühjahr: Umstellung am 28.03.2027 (Sonntag)
  const manon = await as(ids.manon);
  const { rows } = await manon.query(
    "select create_series(2, '14:00', '18:00', '2027-03-16', '2027-04-06', 'Platz', null) as id",
  );
  await su.query("select _materialize('2027-04-30')");
  const { rows: w } = await su.query(
    "select day::text, starts_at, ends_at from availability_windows where series_id = $1 order by day",
    [rows[0].id],
  );
  const byDay = Object.fromEntries(w.map((x) => [x.day, x]));
  assert.equal(byDay["2027-03-23"].starts_at.toISOString(), "2027-03-23T13:00:00.000Z"); // MEZ (UTC+1)
  assert.equal(byDay["2027-03-30"].starts_at.toISOString(), "2027-03-30T12:00:00.000Z"); // MESZ (UTC+2)
  assert.equal(byDay["2027-03-30"].ends_at.toISOString(), "2027-03-30T16:00:00.000Z");
  assert.equal(w.length, 4, "16.3., 23.3., 30.3., 6.4.");

  // Herbst: Umstellung am 25.10.2026
  const { rows: r2 } = await manon.query(
    "select create_series(6, '09:00', '12:00', '2026-10-17', '2026-11-07') as id",
  );
  const { rows: w2 } = await su.query(
    "select day::text, starts_at from availability_windows where series_id = $1 order by day",
    [r2[0].id],
  );
  const by2 = Object.fromEntries(w2.map((x) => [x.day, x.starts_at.toISOString()]));
  assert.equal(by2["2026-10-24"], "2026-10-24T07:00:00.000Z");
  assert.equal(by2["2026-10-31"], "2026-10-31T08:00:00.000Z");

  // Ein 90-Minuten-Termin über die Umstellungsnacht hätte echte 90 Minuten
  const { rows: d } = await su.query(
    "select extract(epoch from (public.berlin_ts('2027-03-28','03:30') - public.berlin_ts('2027-03-28','01:30')))/60 as m",
  );
  assert.equal(Number(d[0].m), 60, "01:30 -> 03:30 sind in der Umstellungsnacht nur 60 Minuten");
});

test("Wochenwechsel: Montag 0:00 Uhr Berliner Zeit, auch über den Jahreswechsel", async () => {
  const q = async (ts) => (await su.query("select public.berlin_week_start($1::timestamptz)::text as d", [ts])).rows[0].d;
  assert.equal(await q("2027-01-03T22:59:59Z"), "2026-12-28"); // So 23:59:59 MEZ
  assert.equal(await q("2027-01-03T23:00:00Z"), "2027-01-04"); // Mo 00:00 MEZ
  assert.equal(await q("2027-03-28T21:59:59Z"), "2027-03-22"); // So 23:59:59 MESZ
  assert.equal(await q("2027-03-28T22:00:00Z"), "2027-03-29"); // Mo 00:00 MESZ
  // Buchungsgrenze = Montag in 3 Wochen 0:00 Berlin
  const { rows } = await su.query(
    "select booking_horizon() = public.berlin_ts(public.berlin_week_start(now()) + 21, '00:00') as ok",
  );
  assert.equal(rows[0].ok, true);
});

test("Serie beenden warnt bei Buchungen; einzelne Serientermine sind änderbar", async () => {
  const manon = await as(ids.manon);
  const anna = await as(ids.anna);
  const startDay = addDays(mondayOf(today), 7 + 3); // Donnerstag nächste Woche
  const { rows } = await manon.query("select create_series(4, '09:00', '11:00', $1) as id", [startDay]);
  const sid = rows[0].id;
  const { rows: ws } = await su.query("select id, day::text from availability_windows where series_id = $1 order by day", [sid]);
  assert.ok(ws.length >= 2);
  // Einzelnen Termin ändern
  await manon.query("select save_window($1, $2, '10:00', '11:00')", [ws[0].id, ws[0].day]);
  const { rows: changed } = await su.query("select detached from availability_windows where id = $1", [ws[0].id]);
  assert.equal(changed[0].detached, true);
  // Einzelnen Serientermin löschen: kommt nicht wieder
  await manon.query("select delete_window($1)", [ws[1].id]);
  await manon.query("select get_calendar($1::date, $1::date + 6)", [mondayOf(today)]);
  const { rows: del } = await su.query("select deleted from availability_windows where id = $1", [ws[1].id]);
  assert.equal(del[0].deleted, true);

  await book(anna, ids.annaHorse, await berlin(ws[0].day, "10:00"));
  await rejects(manon.query("select end_series($1, $2)", [sid, addDays(ws[0].day, -1)]), "P0002");
  await manon.query("select end_series($1, $2, true)", [sid, addDays(ws[0].day, -1)]);
  const { rows: left } = await su.query("select count(*)::int as n from availability_windows where series_id = $1", [sid]);
  assert.equal(left[0].n, 0);
  await su.query("delete from bookings");
});

test("Warteliste: nur eigene Pferde, nur mit Buchungsrecht", async () => {
  const anna = await as(ids.anna);
  const clara = await as(ids.clara);
  await anna.query("insert into waitlist (window_id, owner_id, horse_id, minutes) values ($1, $2, $3, 60)", [ids.winNext, ids.anna, ids.annaHorse]);
  await rejects(
    anna.query("insert into waitlist (window_id, owner_id, horse_id) values ($1, $2, $3)", [ids.winNext, ids.ben, ids.benHorse]),
    "42501",
  );
  await rejects(
    clara.query("insert into waitlist (window_id, owner_id, horse_id) values ($1, $2, $3)", [ids.winNext, ids.clara, ids.claraHorse]),
    "42501",
  );
  // Nach eigener Buchung verschwindet der Wartelisteneintrag
  await book(anna, ids.annaHorse, await berlin(nextWeekTue, "14:00"));
  const { rows } = await su.query("select count(*)::int as n from waitlist");
  assert.equal(rows[0].n, 0);
  await su.query("delete from bookings");
});

test("Monatsübersicht und geritten markieren", async () => {
  const manon = await as(ids.manon);
  const anna = await as(ids.anna);
  const id = await book(manon, ids.annaHorse, await berlin(yesterday, "10:00"), 90);
  await rejects(anna.query("select mark_ridden($1, true, 'super')", [id]), "42501");
  await manon.query("select mark_ridden($1, true, 'Lief super, viel Schritt')", [id]);
  const { rows } = await manon.query("select month_stats($1::date) as s", [yesterday]);
  const row = rows[0].s.find((r) => r.horse_name === "Luna");
  assert.equal(row.geritten, 1);
  assert.equal(row.minuten, 90);
  const { rows: own } = await anna.query("select ride_note from bookings where id = $1", [id]);
  assert.equal(own[0].ride_note, "Lief super, viel Schritt");
  await su.query("delete from bookings");
});

test("Admin wird nur über app_metadata (Server), nicht über Nutzerdaten", async () => {
  const manon = await createUser(su, "manon2@x.example", "Manon Theobald", {}, { role: "admin" });
  const sneaky = await createUser(su, "frech@x.example", "Frech", {});
  await su.query("update auth.users set raw_user_meta_data = raw_user_meta_data || '{\"role\":\"admin\"}' where id = $1", [sneaky]);
  const { rows } = await su.query("select id, role, username from profiles where id = any($1)", [[manon, sneaky]]);
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  assert.equal(byId[manon].role, "admin");
  assert.equal(byId[manon].username, "manon2");
  assert.equal(byId[sneaky].role, "besitzer");
  // Benutzernamen sind eindeutig
  await rejects(su.query("insert into auth.users (email, raw_user_meta_data) values ('anders@x.example', '{\"username\":\"manon2\"}')"), "23505");
});

test("Admin-Rolle wird auch übernommen, wenn app_metadata erst nachträglich gesetzt wird (wie bei Supabase)", async () => {
  const id = await createUser(su, "spaet@x.example", "Später", {});
  await su.query(`update auth.users set raw_app_meta_data = '{"role":"admin","provider":"email"}' where id = $1`, [id]);
  const { rows } = await su.query("select role from profiles where id = $1", [id]);
  assert.equal(rows[0].role, "admin");
});

test("Mitteilungen: Schlüssel bleiben geheim, nur Manon meldet Geräte an", async () => {
  await su.query("insert into app_secrets (id, vapid_public, vapid_private) values (1, 'pub', 'geheim') on conflict do nothing");
  const anna = await as(ids.anna);
  const manon = await as(ids.manon);
  const anon = await as(null);
  for (const c of [anna, manon, anon]) {
    const { rows } = await c.query("select * from app_secrets").catch(() => ({ rows: [] }));
    assert.equal(rows.length, 0, "niemand außer dem Server sieht die Schlüssel");
  }
  await rejects(
    anna.query("insert into push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, 'https://x/1', 'a', 'b')", [ids.anna]),
    "42501",
  );
  await rejects(
    manon.query("insert into push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, 'https://x/2', 'a', 'b')", [ids.anna]),
    "42501",
  );
  await manon.query("insert into push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, 'https://x/3', 'a', 'b')", [ids.manon]);
  const { rows: own } = await anna.query("select * from push_subscriptions");
  assert.equal(own.length, 0, "Besitzer sehen Manons Geräte nicht");
});
