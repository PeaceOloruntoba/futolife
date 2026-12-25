import type { ReactNode } from "react";
import { AppNavigation } from "@/components/app-navigation";
import { IncomingCall } from "@/features/calls/incoming-call";
export default function AppLayout({ children }: { children: ReactNode }) { return <><div className="app-main">{children}</div><IncomingCall /><AppNavigation /></>; }
