import { useLocalState } from "@/features/community/local-state";

// UI-only event concept. The handoff has activity logs but no campus-events table.
export type CampusEvent = {
  id: string; title: string; description: string; location: string; category: string; starts_at: string;
  status: "draft" | "reviewed" | "published";
};
const events: CampusEvent[] = [
  { id: "campus-reading-night", title: "Campus reading night", description: "Bring your notes for a shared evening of revision in the library.",
    location: "Main Library", category: "Study", starts_at: "2027-01-14T19:30:00+01:00", status: "published" },
  { id: "engineering-meetup", title: "Engineering student meetup", description: "Meet classmates and share projects from across the department.",
    location: "SEET Complex", category: "Meetup", starts_at: "2027-01-20T15:00:00+01:00", status: "published" },
];
export function useCampusEvents() { return useLocalState("futolife:preview:campus-events", events); }
export function useEventInterests() { return useLocalState<string[]>("futolife:preview:event-interests", []); }
export function eventDate(date: string) {
  return new Date(date).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });
}
