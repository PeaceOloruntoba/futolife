import type { ReactNode } from "react";
import { requireAuth } from "@/components/auth/require-auth";
export default async function Layout({ children }: { children: ReactNode }) { await requireAuth("/me"); return children; }
