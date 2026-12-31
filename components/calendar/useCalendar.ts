"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { addDays, currentWeekStart, nextWeekBoundary } from "@/lib/time";
import type { CalendarData } from "@/lib/types";

/** Lädt eine Woche, hört live auf Änderungen und wechselt montags 0:00 automatisch. */
export function useCalendar() {
  const [currentWeek, setCurrentWeek] = useState(() => currentWeekStart());
  const [week, setWeek] = useState(currentWeek);
  const [data, setData] = useState<CalendarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const weekRef = useRef(week);
  weekRef.current = week;

  const load = useCallback(async (w: string, quiet = false) => {
    if (!quiet) setLoading(true);
    const { data, error } = await supabaseBrowser().rpc("get_calendar", { p_from: w, p_to: addDays(w, 6) });
    if (w !== weekRef.current) return; // inzwischen weitergeblättert
    if (error) setError(friendlyError(error));
    else {
      setError(null);
      setData(data as CalendarData);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load(week);
  }, [week, load]);

  const reload = useCallback(() => load(weekRef.current, true), [load]);

  // Live-Updates von allen Geräten
  useEffect(() => {
    const sb = supabaseBrowser();
    let t: ReturnType<typeof setTimeout> | undefined;
    const channel = sb
      .channel("kalender")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "calendar_events" }, () => {
        clearTimeout(t);
        t = setTimeout(reload, 250);
      })
      .subscribe();
    return () => {
      clearTimeout(t);
      sb.removeChannel(channel);
    };
  }, [reload]);

  // Wochenwechsel Montag 0:00 (Europe/Berlin) + Aufwachen aus dem Hintergrund
  useEffect(() => {
    const check = () => {
      const now = currentWeekStart();
      setCurrentWeek((prev) => {
        if (prev !== now) {
          setWeek((w) => (w === prev ? now : w)); // wer die aktuelle Woche ansah, springt mit
        }
        return now;
      });
    };
    const ms = nextWeekBoundary().getTime() - Date.now() + 500;
    const timer = setTimeout(check, Math.min(ms, 2 ** 31 - 1));
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        check();
        reload();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [currentWeek, reload]);

  return { week, setWeek, currentWeek, data, loading, error, reload };
}
