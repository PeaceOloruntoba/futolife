import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";

const screens: Record<string, { title: string; description: string }> = {
  explore: { title: "Explore FUTO", description: "Your campus game space. Missions, streaks, rewards, and gameplay will be designed from your screens." },
  map: { title: "Campus map", description: "Explore the campus map, browse the directory, and preview directions." },
  "map/directory": { title: "Campus directory", description: "Browse campus places and find the destination you need." },
  "map/directory/[place]": { title: "Place details", description: "Review this place and preview directions." },
  hub: { title: "Study Hub", description: "Find your study squad, class schedule, and focus sessions." },
  "hub/squads": { title: "Study squads", description: "Create or join a squad and study together." },
  "hub/schedule": { title: "Class schedule", description: "Keep your class sessions organized in one place." },
  "hub/sessions": { title: "Study sessions", description: "Discover and join a class study session." },
  "hub/focus": { title: "Focus sessions", description: "Join a live focus room with your study community." },
  "hub/focus/[session]": { title: "Focus room", description: "Join your group in a focused, live study room." },
  chats: { title: "Chats", description: "Open a conversation or catch up with the community gist feed." },
  "chats/gist": { title: "Gist feed", description: "Share posts, react, and join the conversation." },
  "chats/direct": { title: "Direct chats", description: "Your one-to-one conversations." },
  "chats/direct/[conversation]": { title: "Conversation", description: "Continue your private conversation." },
  "chats/groups": { title: "Group chats", description: "Your group conversations, including study squads." },
  "chats/groups/[conversation]": { title: "Group conversation", description: "Catch up with your group." },
  "chats/friends": { title: "Friends", description: "Find people, connect, and manage friend requests." },
  "chats/friends/requests": { title: "Friend requests", description: "Review requests and connect with your classmates." },
  "chats/friends/[profile]": { title: "Friend profile", description: "View a community member’s profile." },
  me: { title: "Me", description: "Your profile and FUTO Life preferences." },
  "me/profile": { title: "Profile", description: "Manage your profile details and avatar." },
  "me/controls": { title: "Controls", description: "Set your preferred game controls." },
  "me/graphics": { title: "Graphics", description: "Adjust visual quality for your device." },
  "me/audio": { title: "Audio", description: "Manage game and notification sound levels." },
  "me/privacy": { title: "Privacy", description: "Choose how your account and activity appear." },
  "me/notifications": { title: "Notifications", description: "Choose which updates you want to receive." },
};

export function generateStaticParams() {
  return Object.keys(screens).map((key) => {
    const [section, ...path] = key.split("/");
    return { section, path: path.map((part) => part.startsWith("[") ? "sample" : part) };
  });
}

export default async function AppScreen({ params }: { params: Promise<{ section: string; path?: string[] }> }) {
  const { section, path = [] } = await params;
  const key = [section, ...path].join("/");
  const content = screens[key] ?? (section === "map" && path.length === 2 && path[0] === "directory" ? screens["map/directory/[place]"] : section === "hub" && path[0] === "focus" && path.length === 2 ? screens["hub/focus/[session]"] : section === "chats" && path.length === 2 && ["direct", "groups"].includes(path[0]) ? screens[`chats/${path[0]}/[conversation]`] : section === "chats" && path.length === 2 && path[0] === "friends" ? screens["chats/friends/[profile]"] : undefined);
  if (!content) notFound();
  return <PageShell eyebrow={section} title={content.title} description={content.description} />;
}
