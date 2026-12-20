import Link from "next/link";
import { Avatar, CampusBrand, CommunityHeading } from "@/features/community/ui";
import { ChatThread } from "./chat-thread";
import { members, spaces } from "./chat-data";

export function ChatTabs({ gist = false }: { gist?: boolean }) {
  return <nav className="chat-tabs" aria-label="Chat sections">
    <Link href="/chats" aria-current={!gist ? "page" : undefined}>Chats</Link>
    <Link href="/chats/gist" aria-current={gist ? "page" : undefined}>Gist feed</Link>
  </nav>;
}

function spaceHref(slug: string) {
  return slug === "amaka" ? "/chats/direct/amaka" : `/chats/groups/${slug}`;
}

export function ChatScreen({ conversation }: { conversation?: string }) {
  const selected = spaces.find(space => space.slug === (conversation ?? "seet-27")) ?? spaces[0];
  return <main className={`community-page chat-page ${conversation ? "show-thread" : "show-spaces"}`}>
    <CampusBrand />
    <CommunityHeading eyebrow="04  /  Campus community" title={conversation ? selected.name : "Campus chats"} action={<ChatTabs />} />
    <div className="chat-grid">
      <aside className="community-card chat-spaces">
        <p className="community-kicker">Your spaces</p>
        {spaces.map(space => <section key={space.slug}>
          <h3>{space.category}</h3>
          <Link href={spaceHref(space.slug)} className="space-link" aria-current={selected.slug === space.slug ? "page" : undefined}>
            <Avatar name={space.avatar} size={42} /><span><strong>{space.name}</strong><small>{space.subtitle}</small></span>
            {space.unread > 0 && <b>{space.unread}</b>}
          </Link>
        </section>)}
        <Link className="community-text-link" href="/chats/friends">Find friends & requests →</Link>
      </aside>
      <section className="community-card chat-thread">
        <div className="thread-title"><div><p className="community-kicker">{selected.name}  /  24 members</p><h2>Engineering gist</h2></div>
          <Link className="thread-back" href="/chats">← Spaces</Link></div>
        <ChatThread key={selected.slug} conversation={selected.slug} />
      </section>
      <aside className="community-card chat-members">
        <p className="community-kicker">{selected.name}  /  Members</p><h2>Who’s around</h2>
        {members.map(member => <Link href={`/chats/friends/${member.avatar.toLowerCase()}`} className="member-row" key={member.name}>
          <Avatar name={member.avatar} size={49} /><span><strong>{member.name}</strong><small>{member.status}</small></span>
        </Link>)}
      </aside>
    </div>
  </main>;
}
