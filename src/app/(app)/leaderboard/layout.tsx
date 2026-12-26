import type { ReactNode } from "react";
import { requireAuth } from "@/components/auth/require-auth";
export default async function LeaderboardLayout({ children }: { children: ReactNode }) { await requireAuth("/leaderboard"); return children; }
