import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PagePlaceholder } from "@/components/page-placeholder";
import {
  ADMIN_SECTIONS,
  canAccessSection,
  type AdminRole,
  type AdminSection,
} from "@/lib/admin/access";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin workspace",
  robots: { index: false, follow: false },
};

const sectionContent: Record<AdminSection, { title: string; description: string }> = {
  dashboard: {
    title: "Admin dashboard",
    description: "Platform overview and operational status.",
  },
  users: {
    title: "User management",
    description: "Account review, invitations, and moderation controls.",
  },
  opportunity: {
    title: "Opportunity publishing",
    description: "Review and manage opportunity listings and editorial content.",
  },
  applications: {
    title: "Opportunity apply clicks",
    description: "Review aggregate apply activity recorded by the platform.",
  },
  community: {
    title: "Community moderation",
    description: "Review reports and moderation activity from the community.",
  },
  campus: {
    title: "Campus data",
    description: "Manage campus places, evidence, and location confidence.",
  },
  activities: {
    title: "Activity log",
    description: "Review administrative and account activity records.",
  },
  settings: {
    title: "Workspace settings",
    description: "Manage administrator roles and workspace configuration.",
  },
};

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!ADMIN_SECTIONS.includes(section as AdminSection)) notFound();

  const supabase = await createClient();
  if (!supabase) redirect("/");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/?auth=signin&next=%2Fadmin%2Fdashboard");

  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);
  const roles = (data ?? []).map((row) => row.role as AdminRole);
  const currentSection = section as AdminSection;
  if (!canAccessSection(roles, currentSection)) redirect("/admin/dashboard");

  const content = sectionContent[currentSection];
  const links = ADMIN_SECTIONS.filter((item) => canAccessSection(roles, item)).map(
    (item) => ({
      href: `/admin/${item}`,
      label: sectionContent[item].title,
    }),
  );

  return (
    <PagePlaceholder
      eyebrow="ADMIN WORKSPACE"
      title={content.title}
      description={content.description}
      links={links}
    />
  );
}
