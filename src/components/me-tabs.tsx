import { SectionTabs } from "@/components/section-tabs";

export function MeTabs() {
  return <SectionTabs items={[{ href: "/me/profile", label: "Profile" }, { href: "/me/controls", label: "Controls" }, { href: "/me/graphics", label: "Graphics" }, { href: "/me/audio", label: "Audio" }, { href: "/me/privacy", label: "Privacy" }, { href: "/me/notifications", label: "Notifications" }]} />;
}
