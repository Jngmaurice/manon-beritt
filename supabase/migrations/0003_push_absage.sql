-- =====================================================================
-- Mitteilungen auch bei Absage und Änderung durch Besitzer.
-- Nach 0002_push.sql einmal im SQL Editor ausführen.
-- =====================================================================

-- Absagen höchstens einmal melden
alter table public.bookings add column if not exists cancel_notified_at timestamptz;

-- Änderungen: Zeitpunkt der letzten Meldung (gegen doppeltes Senden)
alter table public.bookings add column if not exists change_notified_at timestamptz;
