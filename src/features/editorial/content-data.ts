export type PublishingStatus = "draft" | "pending_review" | "published" | "rejected" | "archived";
export type Opportunity = {
  id: string; title: string; slug: string; organization: string; category_id: string | null;
  summary: string; description: string; eligibility: string; benefits: string; required_documents: string;
  location: string; deadline: string | null; application_instructions: string; source_url: string;
  application_url: string; status: PublishingStatus; featured: boolean;
};
export type Article = {
  id: string; title: string; slug: string; excerpt: string; content: string; section: string;
  cover_image_url: string | null; status: PublishingStatus; featured: boolean; author_name: string; published_at?: string | null;
};
export type Category = { id: string; name: string; slug: string; description: string };
export function makeSlug(title: string) {
  return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
export function formatDeadline(value: string | null) {
  return value ? new Date(value).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" }) : "No deadline listed";
}
