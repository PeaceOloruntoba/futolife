"use client";


import { LoadingState } from "@/components/loading-state";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Avatar, CampusBrand, CommunityHeading } from "@/features/community/ui";
import { createClient } from "@/lib/supabase/client";
import { useCommunityUser } from "./use-community-user";
import { ChatThread } from "./chat-thread";
import { dispatchNotificationPush } from "@/lib/notifications/dispatch-client";
import { FiArrowLeft, FiPhoneCall, FiVideo } from "react-icons/fi";
import { ProfileAvatar } from "./profile-avatar";
import { CallIconButton } from "@/features/calls/call-controls";

type Conversation = { id: string; kind: "direct" | "group"; title: string | null; created_at: string; displayName: string; avatarUrl: string | null; peerId: string | null; memberCount: number };
type Profile = { id: string; display_name: string; avatar_url: string | null; department: string | null };

export function ChatTabs({ gist = false }: { gist?: boolean }) {
  return <nav className="chat-tabs" aria-label="Chat sections">
    <Link href="/chats" aria-current={!gist ? "page" : undefined}>Chats</Link>
    <Link href="/chats/gist" aria-current={gist ? "page" : undefined}>Gist feed</Link>
  </nav>;
}

export function ChatScreen({ conversation, kind }: { conversation?: string; kind?: "direct" | "group" }) {
  const router = useRouter();
  const { user, loading: authLoading } = useCommunityUser();
  const [items, setItems] = useState<Conversation[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [friends, setFriends] = useState<Profile[]>([]);
  const [participantsByConversation, setParticipantsByConversation] = useState<Record<string, Profile[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [groupTitle, setGroupTitle] = useState("");
  const [groupMembers, setGroupMembers] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [callBusy, setCallBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const supabase = createClient();
      const [{ data: memberships, error: membershipError }, { data: friendships, error: friendsError }] = await Promise.all([
        supabase.from("conversation_members").select("conversation_id").eq("profile_id", user.id),
        supabase.from("friendships").select("requester_id,addressee_id").eq("status", "accepted").or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`),
      ]);
      if (membershipError) throw membershipError;
      if (friendsError) throw friendsError;
      const ids = (memberships ?? []).map(row => row.conversation_id);
      const friendIds = [...new Set((friendships ?? []).map(row => row.requester_id === user.id ? row.addressee_id : row.requester_id))];
      if (!ids.length) {
        setItems([]); setProfiles([]);
        const { data: people, error: peopleError } = friendIds.length ? await supabase.from("profiles").select("id,display_name,avatar_url,department").in("id", friendIds) : { data: [], error: null };
        if (peopleError) throw peopleError;
        setFriends((people ?? []) as Profile[]); setLoading(false); return;
      }
      const [{ data: conversations, error: conversationsError }, { data: members, error: membersError }] = await Promise.all([
        supabase.from("conversations").select("id,kind,title,created_at").in("id", ids).order("created_at", { ascending: false }),
        supabase.from("conversation_members").select("conversation_id,profile_id").in("conversation_id", ids),
      ]);
      if (conversationsError) throw conversationsError;
      if (membersError) throw membersError;
      const otherIds = [...new Set([...(members ?? []).map(row => row.profile_id).filter(id => id !== user.id), ...friendIds])];
      const { data: people, error: peopleError } = otherIds.length
        ? await supabase.from("profiles").select("id,display_name,avatar_url,department").in("id", otherIds)
        : { data: [], error: null };
      if (peopleError) throw peopleError;
      const byId = new Map(((people ?? []) as Profile[]).map(person => [person.id, person]));
      setProfiles((people ?? []) as Profile[]);
      setFriends(friendIds.map(id => byId.get(id)).filter((person): person is Profile => Boolean(person)));
      setParticipantsByConversation(Object.fromEntries((conversations ?? []).map(item => [item.id,
        (members ?? []).filter(row => row.conversation_id === item.id).map(row => byId.get(row.profile_id)).filter((person): person is Profile => Boolean(person)),
      ])));
      setItems(((conversations ?? []) as Omit<Conversation, "displayName" | "avatarUrl" | "peerId" | "memberCount">[]).map(item => {
        const participants = (members ?? []).filter(row => row.conversation_id === item.id);
        const other = participants.map(row => byId.get(row.profile_id)).find(Boolean);
        return { ...item, displayName: item.kind === "group" ? item.title || "Group chat" : other?.display_name || "Direct message", avatarUrl: item.kind === "direct" ? other?.avatar_url ?? null : null, peerId: item.kind === "direct" ? other?.id ?? null : null, memberCount: participants.length };
      }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load conversations."); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { if (!authLoading) void load(); }, [authLoading, load]);
  const selected = items.find(item => item.id === conversation && (!kind || item.kind === kind));
  const visible = items.filter(item => !kind || item.kind === kind);

  async function createGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || groupMembers.length === 0 || !groupTitle.trim()) return;
    setCreating(true); setError("");
    try {
      const supabase = createClient();
      const { data: created, error: createError } = await supabase.from("conversations").insert({ kind: "group", title: groupTitle.trim(), created_by: user.id }).select("id").single();
      if (createError || !created) throw createError ?? new Error("Could not create group.");
      const memberRows = [...new Set([user.id, ...groupMembers])].map(profile_id => ({ conversation_id: created.id, profile_id }));
      const { error: membersError } = await supabase.from("conversation_members").insert(memberRows);
      if (membersError) {
        await supabase.from("conversations").delete().eq("id", created.id).eq("created_by", user.id);
        throw membersError;
      }
      void dispatchNotificationPush("message", created.id);
      router.push(`/chats/groups/${created.id}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create group."); }
    finally { setCreating(false); }
  }

  async function startCall(mediaKind: "audio" | "video") {
    if (!selected) return;
    setCallBusy(true); setError("");
    const { data, error: callError } = await createClient().rpc("create_study_call", { p_conversation_id: selected.id, p_media_kind: mediaKind });
    if (callError) setError(callError.message);
    else { void dispatchNotificationPush("call_invite", String(data)); router.push(`/calls/${data}?start=1`); }
    setCallBusy(false);
  }

  const isDetail = Boolean(conversation) || (kind === "group" && createOpen);
  return <main className={`community-page chat-page ${isDetail ? "show-thread" : "show-spaces"}`}>
    {!selected && <><CampusBrand />
      <CommunityHeading eyebrow="04 / Campus community" title={kind === "group" ? "Group chats" : kind === "direct" ? "Direct messages" : "Campus chats"} action={<ChatTabs />} /></>}
    <div className="chat-grid">
      <aside className="community-card chat-spaces">
        <div className="friends-toolbar"><p className="community-kicker">Your conversations</p>{kind === "group" && <button className="community-secondary" onClick={() => setCreateOpen(!createOpen)}>＋ New group</button>}</div>
        <nav aria-label="Conversations">
          {loading ? <LoadingState label="Loading conversations" /> : visible.map(item => <Link href={`/chats/${item.kind === "direct" ? "direct" : "groups"}/${item.id}`} className="space-link" aria-current={item.id === conversation ? "page" : undefined} key={item.id}>
            <ProfileAvatar name={item.displayName} url={item.avatarUrl} size={46} /><span><strong>{item.displayName}</strong><small>{item.kind === "group" ? `${item.memberCount} members` : "Direct conversation"}</small></span>
          </Link>)}
          {!loading && !visible.length && <p>{kind === "group" ? "No group chats yet." : kind === "direct" ? "No direct conversations yet." : "Your conversations will appear here."}</p>}
        </nav>
        <Link className="community-text-link" href="/chats/friends">Find friends & requests →</Link>
        <div className="chat-list-links"><Link href="/chats/direct">Direct messages</Link><Link href="/chats/groups">Group chats</Link></div>
      </aside>
      <section className="community-card chat-thread">
        {error && <p role="alert">{error}</p>}
        {createOpen && kind === "group" && <form className="group-create-form" onSubmit={createGroup}>
          <p className="community-kicker">Friend group chat</p><label>Group name<input value={groupTitle} maxLength={80} required onChange={event => setGroupTitle(event.target.value)} /></label>
          <fieldset><legend>Choose friends</legend>{friends.map(person => <label key={person.id}><input type="checkbox" checked={groupMembers.includes(person.id)} onChange={() => setGroupMembers(old => old.includes(person.id) ? old.filter(id => id !== person.id) : [...old, person.id])} /> {person.display_name}</label>)}{!friends.length && <p>Add a friend before creating a group.</p>}</fieldset>
          <button className="community-primary" disabled={creating || !groupMembers.length}>{creating ? "Creating…" : "Create group →"}</button>
        </form>}
        {selected ? <>
          <div className="thread-title"><Link className="thread-back" href="/chats" aria-label="Back to conversations" title="Back"><FiArrowLeft /></Link>
            {selected.peerId ? <Link className="thread-profile-link" href={`/chats/friends/${selected.peerId}`}>
              <ProfileAvatar name={selected.displayName} url={selected.avatarUrl} size={40} /><h2>{selected.displayName}</h2>
            </Link> : <><ProfileAvatar name={selected.displayName} url={selected.avatarUrl} size={40} /><h2>{selected.displayName}</h2></>}
            <div className="thread-call-actions"><CallIconButton icon={FiPhoneCall} label="Start audio call" disabled={callBusy} onClick={() => void startCall("audio")} /><CallIconButton icon={FiVideo} label="Start video call" disabled={callBusy} onClick={() => void startCall("video")} />{callBusy && <span role="status">Calling…</span>}</div></div>
          <ChatThread key={selected.id} conversation={selected.id} />
        </> : <div className="chat-empty"><p className="community-kicker">Stay in touch</p><h2>{kind === "group" ? "Start a group chat" : "Choose a conversation"}</h2><p>Message accepted friends or create a group with people you know.</p>
          <Link className="community-primary" href="/chats/friends">Find friends →</Link>
          {kind === "group" && <button className="community-secondary" onClick={() => setCreateOpen(true)}>＋ Create friend group</button>}
        </div>}
      </section>
      <aside className="community-card chat-members">
        <p className="community-kicker">{selected?.displayName ?? "Your people"} / Members</p><h2>{selected ? selected.kind === "group" ? "Group members" : "Conversation" : "Find friends"}</h2>
        {(participantsByConversation[selected?.id ?? ""] ?? []).filter(person => person.id !== user?.id).map(person => <Link href={`/chats/friends/${person.id}`} className="member-row" key={person.id}><Avatar name={person.display_name} avatarUrl={person.avatar_url} size={49} /><span><strong>{person.display_name}</strong><small>{person.department ?? "FUTO Life member"}</small></span></Link>)}
        <Link className="community-secondary" href="/chats/friends">Friends</Link>
      </aside>
    </div>
  </main>;
}
