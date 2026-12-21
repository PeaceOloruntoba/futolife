"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import type { ReactNode } from "react";

export const adminSections = [
  ["dashboard", "Dashboard"], ["users", "Users"], ["opportunities", "Publishing"],
  ["applications", "Apply clicks"], ["community", "Community"], ["campus", "Campus data"],
  ["activities", "Activity log"], ["settings", "Workspace settings"],
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  return <div className="admin-workspace">
    <aside className="admin-sidebar">
      <Link className="admin-brand" href="/admin/dashboard"><Image src="/images/logo.webp" width={46} height={46} alt="" /><span>FUTO LIFE<small>Admin workspace</small></span></Link>
      <nav aria-label="Admin sections">{adminSections.map(([slug, label]) => <Link key={slug} href={`/admin/${slug}`} aria-current={path === `/admin/${slug}` ? "page" : undefined}>{label}</Link>)}</nav>
      <Link className="admin-return" href="/explore">← Back to campus</Link>
    </aside>
    <main className="admin-main"><header className="admin-top"><span>Workspace / Administration</span><span>UI preview</span></header>{children}</main>
  </div>;
}
