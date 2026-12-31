export type Role = "admin" | "besitzer";

export type Profile = {
  id: string;
  role: Role;
  name: string;
  username: string;
  email: string | null;
  color: string;
  sort_order: number;
  active: boolean;
  can_book: boolean;
  can_cancel: boolean;
  sees_names: boolean;
  ical_token: string;
};

export type Horse = {
  id: string;
  owner_id: string;
  name: string;
  stable: string | null;
  notes: string | null;
  active: boolean;
};

export type CalWindow = {
  id: string;
  series_id: string | null;
  day: string;
  starts_at: string;
  ends_at: string;
  location: string | null;
  note: string | null;
  detached: boolean;
};

export type CalBooking = {
  id: string | null;
  window_id: string | null;
  starts_at: string;
  ends_at: string;
  blocked_until: string;
  status: "gebucht" | "geritten" | "abgesagt";
  mine: boolean;
  masked: boolean;
  owner_id?: string;
  owner_name?: string;
  color?: string;
  horse_id?: string;
  horse_name?: string;
  note?: string | null;
  ride_note?: string | null;
};

export type CalBlock = { id: string; from_day: string; to_day: string; kind: "urlaub" | "krank" | "sonstiges"; reason: string | null };

export type CalWait = {
  id: string;
  window_id: string;
  owner_id: string;
  owner_name: string;
  horse_name: string;
  minutes: number;
  mine: boolean;
};

export type CalendarData = {
  now: string;
  horizon: string;
  settings: { buffer_minutes: number; cancel_hours: number };
  windows: CalWindow[];
  bookings: CalBooking[];
  blocks: CalBlock[];
  waitlist: CalWait[];
};

export type AffectedBooking = { id: string; starts_at: string; ends_at: string; owner_name: string; horse_name: string; color: string };

export type Series = {
  id: string;
  weekday: number;
  start_time: string;
  end_time: string;
  valid_from: string;
  valid_until: string | null;
  location: string | null;
  note: string | null;
};
