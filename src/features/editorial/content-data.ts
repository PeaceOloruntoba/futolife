export type PublishingStatus = "draft" | "pending_review" | "published" | "rejected" | "archived";
export type Opportunity = {
  id: string; title: string; slug: string; organization: string; category_id: string | null;
  summary: string; description: string; eligibility: string; benefits: string; required_documents: string;
  location: string; deadline: string | null; application_instructions: string; source_url: string;
  application_url: string; status: PublishingStatus; featured: boolean;
};
export type Article = {
  id: string; title: string; slug: string; excerpt: string; content: string; section: string;
  cover_image_url: string | null; status: PublishingStatus; featured: boolean; author_name: string;
};
export type Category = { id: string; name: string; slug: string; description: string };
export const categories: Category[] = [
  { id: "scholarships", name: "Scholarships", slug: "scholarships", description: "Academic funding" },
  { id: "internships", name: "Internships", slug: "internships", description: "Work placements" },
  { id: "jobs", name: "Jobs", slug: "jobs", description: "Employment opportunities" },
  { id: "grants", name: "Grants", slug: "grants", description: "Project funding" },
];

// Example content for the UI preview. IDs and links are placeholders.
export const sampleOpportunities: Opportunity[] = [{
  id: "sample-scholarship", slug: "campus-scholarship", title: "Campus scholarship programme",
  organization: "Example Education Foundation", category_id: "scholarships",
  summary: "Support for undergraduate students pursuing their next academic goal.",
  description: "A sample scholarship listing showing the information students can review before applying.",
  eligibility: "Undergraduate students. Check the provider’s published requirements.",
  benefits: "Tuition support and academic materials.", required_documents: "Academic transcript and personal statement.",
  location: "Nigeria", deadline: "2027-03-30T23:59:00+01:00", application_instructions: "Review the provider’s application instructions.",
  source_url: "https://example.com", application_url: "https://example.com", status: "published", featured: true,
}, {
  id: "sample-internship", slug: "engineering-internship", title: "Engineering internship programme",
  organization: "Example Engineering Studio", category_id: "internships", summary: "A practical placement for aspiring engineers.",
  description: "A sample internship listing for the opportunity directory.", eligibility: "Engineering students and recent graduates.",
  benefits: "Mentorship and project experience.", required_documents: "CV and portfolio.", location: "Hybrid",
  deadline: null, application_instructions: "Check the provider’s application page.", source_url: "https://example.com",
  application_url: "https://example.com", status: "published", featured: false,
}];
export const sampleArticles: Article[] = [{
  id: "sample-guide", slug: "first-week-campus-guide", title: "Your first week on campus",
  excerpt: "A practical guide to finding your feet at FUTO.", content: "Start at the Main Gate, explore the campus directory and connect with your department’s chat space. Visit the Night Library when you’re ready to study together.",
  section: "Guides", cover_image_url: null, status: "published", featured: true, author_name: "FUTO Life Editorial Team",
}];

export function makeSlug(title: string) {
  return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
export function categoryName(id: string | null) {
  return categories.find(category => category.id === id)?.name ?? "Other";
}
export function formatDeadline(value: string | null) {
  return value ? new Date(value).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" }) : "No deadline listed";
}
