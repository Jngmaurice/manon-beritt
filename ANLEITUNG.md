# Anleitung: Einrichten und Veröffentlichen

Diese Anleitung führt dich Schritt für Schritt von den Dateien bis zur fertigen App auf dem Handy. Programmierkenntnisse brauchst du keine. Plane etwa 30 Minuten ein. E-Mail-Adressen braucht niemand: Angemeldet wird nur mit **Benutzername und Passwort**.

**Was du brauchst (alles kostenlos):**

- ein Konto bei **Supabase** (Datenbank und Login): <https://supabase.com>
- ein Konto bei **GitHub** (dort liegt der Code): <https://github.com>
- ein Konto bei **Vercel** (macht die App im Internet erreichbar): <https://vercel.com>. Am einfachsten meldest du dich dort mit GitHub an.

---

## 1. Supabase-Projekt anlegen

1. Bei Supabase anmelden und **New project** wählen.
2. Name: z. B. `beritt`. Ein sicheres Datenbank-Passwort vergeben und gut aufheben.
3. Als **Region** „Central EU (Frankfurt)“ wählen.
4. **Create new project** klicken und 1–2 Minuten warten.

## 2. Datenbank einrichten

1. Links im Menü **SQL Editor** öffnen und **New query** wählen.
2. Die Datei `supabase/migrations/0001_init.sql` aus diesem Projekt öffnen, den **gesamten Inhalt** kopieren und in den SQL Editor einfügen.
3. Unten rechts auf **Run** klicken. Am Ende muss „Success. No rows returned“ stehen.

Damit sind alle Tabellen, die Regeln gegen Doppelbuchungen und alle Berechtigungen angelegt.

> Live-Updates sind damit automatisch eingeschaltet. Zur Kontrolle: **Database → Publications → supabase_realtime**. Dort sollte die Tabelle `calendar_events` aktiviert sein.

## 3. Login einstellen

Unter **Authentication** (die Menüpunkte können je nach Supabase-Version etwas anders heißen):

1. **Sign In / Providers**: „Allow new users to sign up“ **ausschalten**. So kann sich niemand selbst registrieren. Benutzer legt nur Manon an.
2. Den Anbieter **Email** eingeschaltet lassen. Ihn nutzt die App intern für Benutzername und Passwort. Es werden **keine E-Mails** verschickt.

## 4. Schlüssel heraussuchen

Unter **Project Settings → API** (bzw. **API Keys**) brauchst du drei Werte:

| Name in der App | Wo in Supabase |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL, z. B. `https://abcd1234.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **anon / public** key (oder „Publishable key“) |
| `SUPABASE_SERVICE_ROLE_KEY` | **service_role** key (oder „Secret key“). **Geheim halten!** |

## 5. Code zu GitHub hochladen

1. Bei GitHub **New repository** wählen, Name `beritt`, auf **Private** stellen und **Create** klicken.
2. Am einfachsten geht der Upload mit **GitHub Desktop** (<https://desktop.github.com>): *File → Add local repository*, diesen Projektordner wählen, dann *Publish repository*.
   Alternativ im Browser über „uploading an existing file“. Den Ordner `node_modules` und die Datei `.env.local` dabei **nicht** hochladen.

## 6. Veröffentlichen mit Vercel

1. Bei Vercel **Add New → Project** wählen und das GitHub-Repository `beritt` importieren.
2. Unter **Environment Variables** die drei Werte aus Schritt 4 eintragen, mit genau diesen Namen.
3. **Deploy** klicken und etwa 2 Minuten warten.
4. Vercel zeigt dir die Adresse, z. B. `https://beritt.vercel.app`. Trage sie bei Supabase unter **Authentication → URL Configuration** als **Site URL** ein.
5. Optional kannst du unter **Settings → Domains** eine eigene Domain verbinden, z. B. `termine.manon-theobald.de`.

Ab jetzt wird die App automatisch neu veröffentlicht, sobald du bei GitHub etwas änderst.

## 7. Manons Konto einrichten (einmalig)

Gleich nach dem Veröffentlichen:

1. Öffne `https://DEINE-ADRESSE/einrichten`. Auf der Anmeldeseite gibt es auch einen Hinweis „Erster Start“.
2. Name: **Manon Theobald**, Benutzername: **Manon**. Beides ist schon vorausgefüllt.
3. Manons **Passwort** zweimal eintippen und auf **Konto anlegen und loslegen** tippen.

Dieses Konto hat alle Rechte. Danach ist die Einrichtungsseite **für immer gesperrt**, es kann also kein zweites Verwaltungskonto entstehen. Mach diesen Schritt deshalb direkt nach dem Veröffentlichen.

Die App ist jetzt **leer** und startklar. Manon meldet sich mit **Manon** und ihrem Passwort an. Bei Benutzernamen ist die Groß- und Kleinschreibung egal. Ihr Passwort ändert sie unter *Verwaltung → Einstellungen*.

> Für Fortgeschrittene: Statt der Einrichtungsseite geht auch `ADMIN_PASSWORD='…' npm run seed` (mit `.env.local`, siehe `.env.example`). Mit `DEMO=1` davor kommen Beispieldaten dazu.

## 8. Auf dem Handy installieren

- **iPhone:** Die Adresse in **Safari** öffnen, auf *Teilen* tippen und *Zum Home-Bildschirm* wählen.
- **Android:** Die Adresse in **Chrome** öffnen, auf das Menü ⋮ tippen und *App installieren* bzw. *Zum Startbildschirm hinzufügen* wählen.

Danach startet die App mit dem Hufeisen-Logo wie eine normale App.

## 9. Im Alltag (für Manon)

1. **Verwaltung → Besitzer → Neuer Benutzer:** Name, Benutzername, Passwort, Farbe und Rechte festlegen. Danach schickst du der Person den Link zur App mit Benutzername und Passwort. Hat jemand das Passwort vergessen, vergibst du beim Benutzer unter *Ändern* ein neues.
2. **Pferde → Pferd anlegen:** Besitzer, Name, Stall und Besonderheiten beim Reiten eintragen.
3. **Verwaltung → Freie Zeiten:** Trage z. B. „Dienstag 14:00–18:00, jede Woche“ ein. Einzelne Tage änderst du direkt im Kalender über *Ändern*.
4. **Nach dem Ritt:** Den Termin im Kalender antippen, eine kurze Notiz schreiben und *Als geritten markieren* wählen. Der Besitzer sieht die Notiz unter „Meine Termine“.
5. **Urlaub oder Krankheit:** Unter *Verwaltung → Urlaub & Krankheit* die Tage sperren. Die App zeigt vorher, welche Buchungen dann abgesagt werden.
6. **Handykalender:** Unter „Termine“ auf *Kalender abonnieren* tippen. Die Termine erscheinen dann im Kalender des Handys.

---

## Für Neugierige: Tests ausführen

```bash
npm test
```

```bash
npm run test:db
```

`npm test` prüft die Zeitrechnung: Kalenderwochen, den Wechsel am Montag um 0:00 Uhr, die Sommerzeit und die freien Startzeiten. `npm run test:db` startet eine echte Postgres-Datenbank auf deinem Rechner und prüft unter anderem:

- 12 gleichzeitige Buchungen derselben Zeit ergeben genau eine Buchung
- Pufferzeit, Viertelstunden-Raster, keine Buchung in der Vergangenheit, höchstens 2 Wochen im Voraus
- Besitzer können keine fremden Pferde buchen, keine fremden Termine sehen oder absagen und sich nicht selbst zum Admin machen. Admin wird nur das Konto aus der Einrichtung
- Absagefrist, nur ansehen, Absagerecht
- Fenster kürzen, Urlaub und Serien beenden: erst Warnung, dann Absage
- Sommer- und Winterzeit bei wiederkehrenden Zeiten

## Getroffene Annahmen

- **Keine E-Mails:** Anmeldung nur mit Benutzername und Passwort. Buchungen, Absagen und Ritt-Notizen sieht man direkt in der App, live auf allen Geräten.
- Manon reitet **immer nur ein Pferd gleichzeitig**. Eine Buchung sperrt diese Zeit für alle, auch über Ställe hinweg.
- Startzeiten liegen im **15-Minuten-Raster**.
- Ein Pferd hat **einen** Besitzer. Ein Besitzer kann mehrere Pferde haben.
- Gebucht werden darf **in der aktuellen und den nächsten zwei Wochen**. Manon selbst darf auch weiter voraus planen und Ritte nachtragen.
- Nach Ablauf der Absagefrist kann nur noch Manon ändern oder absagen.
- **Warteliste:** Ist eine Zeit ausgebucht, kann man sich eintragen. Wird etwas frei, sehen alle auf der Liste den Hinweis „Es ist etwas frei geworden“, und wer zuerst bucht, bekommt den Platz.
- Bei Urlaub oder Krankheit und beim Kürzen oder Löschen von Zeiten werden betroffene Buchungen nach einer Warnung **automatisch abgesagt**. Der Grund steht dann bei „Meine Termine“.
- „Sieht Namen anderer“ zeigt Besitzer **und** Pferd. Notizen anderer bleiben immer privat.
- Beim Verschieben im Kalender stehen die freien Zeiten der angezeigten Woche zur Auswahl.
