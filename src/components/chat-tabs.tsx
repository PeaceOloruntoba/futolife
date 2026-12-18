import { SectionTabs } from "@/components/section-tabs";

export function ChatTabs() {
  return <SectionTabs items={[{ href: "/chats", label: "Chats" }, { href: "/chats/gist", label: "Gist" }, { href: "/chats/friends", label: "Friends" }]} />;
}
