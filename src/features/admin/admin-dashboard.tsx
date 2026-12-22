"use client";

import Link from "next/link";
import { useActivities, useArticles, useOpportunities } from "@/features/editorial/content-store";
import { useAdminProfiles, useCampusLocations } from "./admin-data";

export function AdminDashboard() {
  const [profiles] = useAdminProfiles();
  const [places] = useCampusLocations();
  const { rows: opportunities } = useOpportunities();
  const { rows: articles } = useArticles();
  const [activities] = useActivities();
  const metrics = [
    ["Members", profiles.length, "/admin/users"],
    ["Published listings", opportunities.filter(o => o.status === "published").length, "/admin/opportunities"],
    ["Articles", articles.length, "/admin/opportunities"],
    ["Campus places", places.length, "/admin/campus"],
  ];
  const pending = [...opportunities, ...articles].filter(item => item.status === "pending_review").length;
  return <section className="admin-section">
    <div className="admin-heading"><div><p className="community-kicker">Workspace overview</p><h1>Admin dashboard</h1></div></div>
    <div className="admin-metrics">{metrics.map(([label, count, href]) => <Link className="admin-metric" key={label} href={String(href)}>
      <small>{label}</small><strong>{count}</strong><span>View details →</span></Link>)}</div>
    <div className="admin-dashboard-grid">
      <section className="admin-panel"><p className="community-kicker">Editorial queue</p><h2>Pending review</h2>
        <p>{pending} items awaiting review in this preview.</p>
        <Link className="community-primary" href="/admin/opportunities">Open publishing →</Link></section>
      <section className="admin-panel"><p className="community-kicker">Recent workspace activity</p><h2>Latest updates</h2>
        {activities.slice(0, 5).map(a => <p className="admin-activity-row" key={a.id}><strong>{a.action}</strong><small>{a.entity_type} · {new Date(a.created_at).toLocaleDateString("en-NG")}</small></p>)}
        <Link className="community-secondary" href="/admin/activities">View activity log →</Link></section>
    </div>
  </section>;
}
