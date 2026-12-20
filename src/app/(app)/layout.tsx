import type { ReactNode } from "react";
import { AppNavigation } from "@/components/app-navigation";
import "@/features/community/community.css";
export default function AppLayout({ children }: { children: ReactNode }) { return <><div className="app-main">{children}</div><AppNavigation /></>; }
