// Beispieldaten – relativ zur aktuellen Woche, damit sie immer passen.

export const OWNERS = [
  { key: "sabine", name: "Sabine Krüger", email: "sabine@example.com", color: "#6b8f71", can_book: true, can_cancel: true, sees_names: false },
  { key: "jonas", name: "Jonas Weber", email: "jonas@example.com", color: "#b5835a", can_book: true, can_cancel: true, sees_names: false },
  { key: "lea", name: "Lea Hoffmann", email: "lea@example.com", color: "#7a9cc6", can_book: true, can_cancel: true, sees_names: true },
  { key: "schmitt", name: "Familie Schmitt", email: "schmitt@example.com", color: "#c17c74", can_book: true, can_cancel: false, sees_names: false },
  { key: "paula", name: "Paula Becker", email: "paula@example.com", color: "#9a8bc2", can_book: false, can_cancel: false, sees_names: false },
];

export const HORSES = [
  { key: "donner", owner: "sabine", name: "Donnerwetter", stable: "Reitanlage Lindenhof, Box 7", notes: "Schreckhaft bei flatternden Planen. Mind. 15 Min. Schritt am langen Zügel." },
  { key: "mira", owner: "sabine", name: "Mira", stable: "Reitanlage Lindenhof, Box 8", notes: "Junges Pferd, nur Dressur, max. 45 Minuten." },
  { key: "balou", owner: "jonas", name: "Balou", stable: "Hof am Bach", notes: "Gebiss: Olivenkopf. Springt gern – Stangen sind ok." },
  { key: "fiete", owner: "lea", name: "Fiete", stable: "Reitanlage Lindenhof, Box 2", notes: "Läuft nach Pause gern etwas guckig. Gamaschen vorne." },
  { key: "puenktchen", owner: "schmitt", name: "Pünktchen", stable: "Hof am Bach", notes: "Pony, 1,38 m. Bitte nur Halle." },
  { key: "cassi", owner: "paula", name: "Cassiopeia", stable: "Gestüt Rosental", notes: "Nach Sehnenverletzung im Aufbau: nur Schritt und leichter Trab." },
];

/** weekday: 1 = Montag */
export const SERIES = [
  { weekday: 2, start: "14:00", end: "18:00", location: "Reitanlage Lindenhof" },
  { weekday: 4, start: "09:00", end: "12:30", location: "Hof am Bach" },
  { weekday: 6, start: "10:00", end: "14:00", location: "Reitanlage Lindenhof", note: "Samstags auch Gelände möglich" },
];

/** Einzelne Fenster: offset = Tage ab Montag dieser Woche */
export const SINGLE_WINDOWS = [{ offset: 4, start: "15:00", end: "18:00", location: "Gestüt Rosental" }];

/** Buchungen: week 0 = diese Woche, -1 = letzte Woche … */
export const BOOKINGS = [
  { week: -1, weekday: 2, start: "14:00", minutes: 60, horse: "donner", status: "geritten", ride_note: "Lief entspannt, schöne Dehnungshaltung. Rechte Hand noch etwas fest." },
  { week: -1, weekday: 2, start: "15:15", minutes: 45, horse: "fiete", status: "geritten", ride_note: "Viel Trab-Galopp-Übergänge, sehr fleißig." },
  { week: -1, weekday: 4, start: "09:00", minutes: 60, horse: "balou", status: "geritten", ride_note: "Kleiner Parcours, alles prima." },
  { week: -1, weekday: 6, start: "10:00", minutes: 90, horse: "puenktchen", status: "geritten", ride_note: null },
  { week: 0, weekday: 2, start: "14:00", minutes: 60, horse: "mira", status: "auto", note: null },
  { week: 0, weekday: 2, start: "16:00", minutes: 60, horse: "balou", status: "auto", note: "Hufschmied war Montag da" },
  { week: 0, weekday: 4, start: "09:00", minutes: 45, horse: "fiete", status: "auto" },
  { week: 0, weekday: 5, start: "15:00", minutes: 60, horse: "cassi", status: "auto", note: "Nur Schritt bitte" },
  { week: 0, weekday: 6, start: "11:00", minutes: 90, horse: "donner", status: "auto", note: "Gern ins Gelände" },
  { week: 1, weekday: 2, start: "14:00", minutes: 90, horse: "donner", status: "gebucht" },
  { week: 1, weekday: 2, start: "15:45", minutes: 60, horse: "fiete", status: "gebucht" },
  { week: 1, weekday: 2, start: "17:00", minutes: 60, horse: "puenktchen", status: "gebucht" },
  { week: 1, weekday: 4, start: "10:00", minutes: 60, horse: "balou", status: "gebucht" },
  { week: 1, weekday: 6, start: "10:00", minutes: 45, horse: "mira", status: "gebucht" },
];

/** Urlaubstag: Donnerstag in zwei Wochen */
export const BLOCKS = [{ week: 2, weekday: 4, kind: "urlaub", reason: "Turnier mit eigenem Pferd" }];
