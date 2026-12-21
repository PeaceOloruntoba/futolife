"use client";

import { useLocalState } from "@/features/community/local-state";
import { categories, sampleArticles, sampleOpportunities, type Article, type Opportunity, type Category } from "./content-data";

export function useOpportunities() { return useLocalState<Opportunity[]>("futolife:preview:opportunities", sampleOpportunities); }
export function useArticles() { return useLocalState<Article[]>("futolife:preview:articles", sampleArticles); }
export function useCategories() { return useLocalState<Category[]>("futolife:preview:categories", categories); }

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
