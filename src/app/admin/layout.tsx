import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AdminSignOut } from "@/components/admin-signout";
import {
  ADMIN_SECTIONS,
  canAccessSection,
  type AdminRole,
} from "@/lib/admin/access";
import { createClient } from "@/lib/supabase/server";

const sectionLabels: Record<(typeof ADMIN_SECTIONS)[number], string> = {
  dashboard: "Dashboard",
  users: "Users",
  opportunity: "Opportunities",
  applications: "Apply clicks",
  community: "Community",
  campus: "Campus",
  activities: "Activities",
  settings: "Settings",
};

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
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
  if (roles.length === 0) redirect("/");

  const visibleSections = ADMIN_SECTIONS.filter((section) =>
    canAccessSection(roles, section),
  );

  return (
    <div className="admin-workspace">
      <header className="admin-workspace-head">
        <Link className="admin-workspace-brand" href="/admin/dashboard">
          <span className="admin-brand-mark" aria-hidden="true">
            F
          </span>
          <span>
            <b>FUTO LIFE</b>
            <small>Admin workspace</small>
          </span>
        </Link>
        <span className="admin-workspace-account">{user.email}</span>
      </header>
      <div className="admin-workspace-body">
        <nav className="admin-workspace-nav" aria-label="Admin modules">
          {visibleSections.map((section) => (
            <Link key={section} href={`/admin/${section}`}>
              {sectionLabels[section]}
            </Link>
          ))}
          <AdminSignOut />
        </nav>
        <main className="admin-workspace-main">{children}</main>
      </div>
    </div>
  );
}
