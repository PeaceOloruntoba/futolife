import type { ReactNode } from "react";
import { AdminShell } from "@/features/admin/admin-shell";
import "@/features/admin/admin.css";
export const metadata = { robots: { index: false, follow: false } };
export default function Layout({ children }: { children: ReactNode }) { return <AdminShell>{children}</AdminShell>; }
