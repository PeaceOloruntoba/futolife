"use client";

import { useEffect, useState } from "react";
import { useLocalState } from "@/features/community/local-state";
import { createClient } from "@/lib/supabase/client";
import type { Article, Opportunity, Category } from "./content-data";

function useRows<T>(table: string, orderBy = "created_at") {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void createClient().from(table).select("*").order(orderBy, { ascending: orderBy === "name" }).then(({ data, error: queryError }) => {
      if (!active) return;
      if (queryError) setError(queryError.message); else setRows((data ?? []) as T[]);
      setLoading(false);
    });
    return () => { active = false; };
  }, [table, orderBy]);
  return { rows, loading, error, setRows, setError };
}

export function useOpportunities() { return useRows<Opportunity>("opportunities"); }
export function useArticles() { return useRows<Article>("articles"); }
export function useCategories() { return useRows<Category>("opportunity_categories", "name"); }

export type Activity = { id: string; action: string; entity_type: string; entity_id: string; created_at: string; actor: string };
const sampleActivity: Activity[] = [
  { id: "1", action: "Opportunity published", entity_type: "opportunity", entity_id: "campus-scholarship", created_at: "2026-12-18T09:00:00Z", actor: "Editorial team" },
  { id: "2", action: "Article published", entity_type: "article", entity_id: "first-week-campus-guide", created_at: "2026-12-17T12:00:00Z", actor: "Editorial team" },
  { id: "3", action: "Campus place updated", entity_type: "campus", entity_id: "main-library", created_at: "2026-12-16T10:00:00Z", actor: "Platform team" },
];
export function useActivities() { return useLocalState<Activity[]>("futolife:preview:activities", sampleActivity); }
export function addActivity(set: ReturnType<typeof useActivities>[1], action: string, entity_type: string, entity_id: string) {
  set(old => [{ id: crypto.randomUUID(), action, entity_type, entity_id, created_at: new Date().toISOString(), actor: "Local preview" }, ...old]);
}
