import { notFound } from "next/navigation";
import { AdminDashboard } from "@/features/admin/admin-dashboard";
import { AdminPublishing } from "@/features/admin/admin-publishing";
import { AdminActivities, AdminApplyClicks, AdminCampus, AdminCommunity, AdminSettings, AdminUsers } from "@/features/admin/admin-tables";
const sections = { dashboard: AdminDashboard, users: AdminUsers, opportunities: AdminPublishing, applications: AdminApplyClicks, community: AdminCommunity, campus: AdminCampus, activities: AdminActivities, settings: AdminSettings };
export function generateStaticParams() { return Object.keys(sections).map(section => ({ section })); }
export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const Screen = sections[section as keyof typeof sections];
  if (!Screen) notFound();
  return <Screen />;
}
