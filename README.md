# Manon Theobald Beritt – Terminplanung

Web-App (PWA) zur Planung des Bereitens: Manon trägt freie Zeiten ein, die Besitzer buchen sich selbst ein.

**Einrichtung und Veröffentlichung: siehe [ANLEITUNG.md](ANLEITUNG.md).**

## Technik

- Next.js 15 (App Router), TypeScript, Tailwind CSS 4
- Supabase: Postgres, Login mit Benutzername + Passwort (keine E-Mails), Realtime
- Alle Zeiten werden als `timestamptz` (UTC) gespeichert und in Europe/Berlin angezeigt

## Aufbau

| Ordner | Inhalt |
|---|---|
| `supabase/migrations/0001_init.sql` | Komplettes Schema: Tabellen, RLS, Funktionen (`book`, `cancel_booking`, `get_calendar`, …) |
| `app/(app)/kalender` | Wochenkalender (Desktop: 7 Spalten, Handy: Tagesliste) |
| `app/(app)/termine` | Eigene bzw. alle Termine, iCal-Abo |
| `app/(app)/pferde` | Pferdeprofile |
| `app/(app)/admin/*` | Besitzer, freie Zeiten, Sperren, Monatsübersicht, Einstellungen (nur Admin) |
| `app/api/ical/[token]` | iCal-Feed pro Person |
| `lib/time.ts`, `lib/slots.ts` | Zeitzonen-, Wochen- und Slot-Logik |
| `components/Logo.tsx` | Logo (Hufeisen + M) |
| `tests/` | Unit-Tests (Vitest) und Datenbanktests mit echter Postgres |

## Sicherheit

- Doppelbuchungen schließt die Datenbank selbst aus: eine Ausschlussregel (`EXCLUDE USING gist`) auf den Zeitraum *Beginn bis Ende plus Puffer*.
- Besitzer schreiben nie direkt in die Tabellen, sondern nur über `security definer`-Funktionen. Diese prüfen Rolle, Rechte, Absagefrist und Buchungsgrenze.
- Row Level Security auf allen Tabellen: Besitzer lesen nur eigene Buchungen und Pferde. Fremde Buchungen liefert `get_calendar`, je nach Recht ohne Namen.
- Die Verwaltungsseiten prüfen die Admin-Rolle zusätzlich auf dem Server.

## Befehle

```bash
npm run dev        # lokal starten (braucht .env.local)
npm test           # Unit-Tests
npm run test:db    # Datenbanktests (startet lokale Postgres)
npm run seed       # Admin + optional Beispieldaten anlegen
```
