"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import type { Profile } from "@/lib/types";

/** Alle Besitzer (nur für Manon sichtbar – RLS) */
export function useOwners() {
  const [owners, setOwners] = useState<Profile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser()
      .from("profiles")
      .select("*")
      .eq("role", "besitzer")
      .order("sort_order")
      .order("name");
    if (error) setError(friendlyError(error));
    else setOwners(data as Profile[]);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return { owners, setOwners, error, reload: load };
}
