import type { ReactNode } from "react";
import { AdminShell } from "@/features/admin/admin-shell";
import { requireAdmin } from "@/components/auth/require-auth";
import "@/features/admin/admin.css";
export const metadata = { robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: ReactNode }) { await requireAdmin(); return <AdminShell>{children}</AdminShell>; }
