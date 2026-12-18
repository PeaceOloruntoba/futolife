import type { ReactNode } from "react";
import { ChatTabs } from "@/components/chat-tabs";
export default function ChatsLayout({ children }: { children: ReactNode }) { return <>{children}<ChatTabs /></>; }
