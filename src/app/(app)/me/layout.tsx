import type { ReactNode } from "react";
import { MeTabs } from "@/components/me-tabs";
export default function MeLayout({ children }: { children: ReactNode }) { return <>{children}<MeTabs /></>; }
