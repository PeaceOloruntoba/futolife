import type { ReactNode } from "react";
import { requireAuth } from "@/components/auth/require-auth";
export default async function ActivitiesLayout({ children }: { children: ReactNode }) { await requireAuth("/activities"); return children; }
