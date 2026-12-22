import type { ReactNode } from "react";
import { requireAuth } from "@/components/auth/require-auth";
export default async function HubLayout({ children }: { children: ReactNode }) { await requireAuth("/hub"); return children; }
