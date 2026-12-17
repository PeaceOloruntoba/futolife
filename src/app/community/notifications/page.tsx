import type { Metadata } from "next";
import { CommunityNotifications } from "@/components/community-notifications";

export const metadata: Metadata = { title: "Notifications · FUTO Life" };

export default function CommunityNotificationsPage() {
  return <CommunityNotifications />;
}
