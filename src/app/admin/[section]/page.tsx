import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };
const sections: Record<string, string> = {
  dashboard: "Admin dashboard",
  users: "User management",
  opportunities: "Opportunity publishing",
  community: "Community moderation",
  campus: "Campus data",
  activities: "Activity log",
  settings: "Workspace settings",
};

export function generateStaticParams() {
  return Object.keys(sections).map((section) => ({ section }));
}

export default async function AdminSection({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const title = sections[section];
  if (!title) notFound();
  return (
    <PageShell
      eyebrow="Admin workspace"
      title={title}
      description="Administrative tools will be wired to the existing role-based Supabase permissions."
    />
  );
}
