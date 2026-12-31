"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import type { Horse } from "@/lib/types";

export type HorseWithOwner = Horse & {
  owner: { id: string; name: string; color: string; sort_order: number; active: boolean } | null;
};

/** Pferde laden: Besitzer bekommen per RLS nur ihre eigenen, Manon alle. */
export function useHorses() {
  const [horses, setHorses] = useState<HorseWithOwner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser()
      .from("horses")
      .select("*, owner:profiles(id, name, color, sort_order, active)")
      .order("name");
    if (error) setError(friendlyError(error));
    else {
      const list = (data as HorseWithOwner[]).sort(
        (a, b) => (a.owner?.sort_order ?? 0) - (b.owner?.sort_order ?? 0) || a.name.localeCompare(b.name, "de"),
      );
      setHorses(list);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { horses, loading, error, reload: load };
}
