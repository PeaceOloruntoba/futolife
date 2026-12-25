"use client";


import { LoadingState } from "@/components/loading-state";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Avatar, CampusBrand, CommunityHeading } from "@/features/community/ui";
import { ChatTabs } from "./chat-screen";
import { useCommunityUser } from "./use-community-user";
import { dispatchNotificationPush } from "@/lib/notifications/dispatch-client";
import { createClient } from "@/lib/supabase/client";

type Profile = { id: string; display_name: string; department: string | null; avatar_url: string | null; bio: string | null };
type Friendship = { id: string; requester_id: string; addressee_id: string; status: "pending" | "accepted" | "declined" | "cancelled" };

export function FriendsScreen({ mode = "list", profile }: { mode?: "list" | "requests" | "profile"; profile?: string }) {
  const router = useRouter();
  const { user, loading: authLoading } = useCommunityUser();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [target, setTarget] = useState<Profile | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const supabase = createClient();
      const [{ data: friendshipRows, error: friendshipError }, { data: profileRows, error: profileError }] = await Promise.all([
        supabase.from("friendships").select("id,requester_id,addressee_id,status").or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`).order("created_at", { ascending: false }),
        supabase.from("profiles").select("id,display_name,department,avatar_url,bio").ilike("display_name", `%${query.trim()}%`).order("display_name").limit(50),
      ]);
      if (friendshipError) throw friendshipError;
      if (profileError) throw profileError;
      const relationshipIds = [...new Set((friendshipRows ?? []).flatMap(row => [row.requester_id, row.addressee_id]).filter(id => id !== user.id))];
      const lookupIds = [...new Set([...relationshipIds, ...(profile ? [profile] : [])])];
      const { data: relationshipProfiles, error: relationshipError } = lookupIds.length
        ? await supabase.from("profiles").select("id,display_name,department,avatar_url,bio").in("id", lookupIds)
        : { data: [], error: null };
      if (relationshipError) throw relationshipError;
      const nextProfiles = [...new Map([...(profileRows ?? []), ...(relationshipProfiles ?? [])].map(person => [(person as Profile).id, person as Profile])).values()];
      setFriendships((friendshipRows ?? []) as Friendship[]);
      setProfiles(nextProfiles);
      setTarget(nextProfiles.find(item => item.id === profile) ?? null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load friends."); }
    finally { setLoading(false); }
  }, [user, profile, query]);

  useEffect(() => { if (!authLoading) void load(); }, [authLoading, load]);

  const statusFor = (id: string) => friendships.filter(row => row.requester_id === id || row.addressee_id === id)
    .sort((a, b) => ({ accepted: 0, pending: 1, declined: 2, cancelled: 3 }[a.status] - { accepted: 0, pending: 1, declined: 2, cancelled: 3 }[b.status]))[0];
  async function sendRequest(person: Profile) {
    if (!user) return;
    setBusy(person.id); setError("");
    const { data, error: requestError } = await createClient().from("friendships").insert({ requester_id: user.id, addressee_id: person.id, status: "pending" }).select("id,requester_id,addressee_id,status").single();
    if (requestError) setError(requestError.message); else { setFriendships(old => [data as Friendship, ...old]); void dispatchNotificationPush("friend_request", data.id); }
    setBusy("");
  }
  async function respond(row: Friendship, accepted: boolean) {
    if (!user) return;
    setBusy(row.id); setError("");
    const { error: responseError } = await createClient().from("friendships").update({ status: accepted ? "accepted" : "declined" }).eq("id", row.id).eq("addressee_id", user.id).eq("status", "pending");
    if (responseError) setError(responseError.message);
    else { setFriendships(old => old.map(item => item.id === row.id ? { ...item, status: accepted ? "accepted" : "declined" } : item)); if (accepted) void dispatchNotificationPush("friend_accepted", row.id); }
    setBusy("");
  }
  async function openDirect(person: Profile) {
    if (!user) return;
    setBusy(person.id); setError("");
    try {
      const supabase = createClient();
      const { data: memberships, error: membershipError } = await supabase.from("conversation_members").select("conversation_id").eq("profile_id", user.id);
      if (membershipError) throw membershipError;
      const ids = (memberships ?? []).map(row => row.conversation_id);
      if (ids.length) {
        const { data: conversations, error: conversationError } = await supabase.from("conversations").select("id").in("id", ids).eq("kind", "direct");
        if (conversationError) throw conversationError;
        const directIds = (conversations ?? []).map(row => row.id);
        if (directIds.length) {
          const { data: members, error: membersError } = await supabase.from("conversation_members").select("conversation_id,profile_id").in("conversation_id", directIds);
          if (membersError) throw membersError;
          const existing = directIds.find(id => {
            const pair = (members ?? []).filter(row => row.conversation_id === id).map(row => row.profile_id);
            return pair.length === 2 && pair.includes(user.id) && pair.includes(person.id);
          });
          if (existing) { router.push(`/chats/direct/${existing}`); return; }
        }
      }
      const { data: conversation, error: createError } = await supabase.from("conversations").insert({ kind: "direct", title: null, created_by: user.id }).select("id").single();
      if (createError || !conversation) throw createError ?? new Error("Could not create conversation.");
      const { error: membersError } = await supabase.from("conversation_members").insert([{ conversation_id: conversation.id, profile_id: user.id }, { conversation_id: conversation.id, profile_id: person.id }]);
      if (membersError) throw membersError;
      void dispatchNotificationPush("message", conversation.id, person.id);
      router.push(`/chats/direct/${conversation.id}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not start a conversation."); }
    finally { setBusy(""); }
  }

  const incoming = friendships.filter(row => row.status === "pending" && row.addressee_id === user?.id);
  const acceptedIds = new Set(friendships.filter(row => row.status === "accepted").map(row => row.requester_id === user?.id ? row.addressee_id : row.requester_id));
  const visibleProfiles = profiles.filter(person => person.id !== user?.id && person.display_name.toLowerCase().includes(query.trim().toLowerCase()));
  const title = mode === "requests" ? "Friend requests" : mode === "profile" ? target?.display_name ?? "Member profile" : "Friends";
  const relationship = target ? statusFor(target.id) : undefined;

  return <main className="community-page friends-page">
    <CampusBrand /><CommunityHeading eyebrow="04 / Campus community" title={title} action={<ChatTabs />} />
    {error && <p className="community-card" role="alert">{error}</p>}
    {mode === "profile" ? <section className="community-card friends-card profile-card">
      {loading ? <LoadingState label="Loading profile" /> : target ? <>
        <Avatar name={target.display_name} avatarUrl={target.avatar_url} size={90} /><h2>{target.display_name}</h2>
        <p>{target.department || "FUTO Life member"}</p>{target.bio && <p>{target.bio}</p>}
        {relationship?.status === "accepted" ? <button className="community-primary" disabled={busy === target.id} onClick={() => void openDirect(target)}>Message →</button> :
          relationship?.status === "pending" ? <p>{relationship.requester_id === user?.id ? "Friend request sent" : "This member has sent you a friend request."}</p> :
            <button className="community-primary" disabled={busy === target.id} onClick={() => void sendRequest(target)}>{busy === target.id ? "Sending…" : "Add friend →"}</button>}
      </> : <p>Profile unavailable.</p>}
      <Link className="community-secondary" href="/chats/friends">Back to friends</Link>
    </section> : mode === "requests" ? <section className="community-card friends-card">
      <p className="community-kicker">Pending requests for you</p>
      {loading ? <LoadingState label="Loading requests" /> : incoming.length ? incoming.map(row => {
        const person = profiles.find(item => item.id === row.requester_id);
        return <div className="member-row" key={row.id}><Avatar name={person?.display_name} avatarUrl={person?.avatar_url} size={49} /><span><strong>{person?.display_name ?? "FUTO Life member"}</strong><small>{person?.department ?? "Campus community"}</small></span>
          <button className="community-primary" disabled={busy === row.id} onClick={() => void respond(row, true)}>Accept</button><button className="community-secondary" disabled={busy === row.id} onClick={() => void respond(row, false)}>Decline</button></div>;
      }) : <p>No pending friend requests.</p>}
      <Link className="community-secondary" href="/chats/friends">Back to friends</Link>
    </section> : <section className="community-card friends-card">
      <div className="friends-toolbar"><h2>Your friends</h2><Link className="community-secondary" href="/chats/friends/requests">Requests {incoming.length ? `(${incoming.length})` : "→"}</Link></div>
      {loading ? <LoadingState label="Loading friends" /> : <>
        {profiles.filter(person => acceptedIds.has(person.id) && person.id !== user?.id).map(person => <div className="member-row" key={person.id}>
          <Avatar name={person.display_name} avatarUrl={person.avatar_url} size={49} /><span><strong>{person.display_name}</strong><small>{person.department ?? "FUTO Life member"}</small></span>
          <button className="community-secondary" disabled={busy === person.id} onClick={() => void openDirect(person)}>Message</button>
          <Link className="community-secondary" href={`/chats/friends/${person.id}`}>View</Link>
        </div>)}
        {!acceptedIds.size && <p>You haven’t added any friends yet. Find people below to get started.</p>}
        <label className="friend-search">Find people<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search names" /></label>
        {visibleProfiles.filter(person => !acceptedIds.has(person.id)).map(person => {
          const relationshipStatus = statusFor(person.id);
          return <div className="member-row" key={person.id}><Avatar name={person.display_name} avatarUrl={person.avatar_url} size={49} /><span><strong>{person.display_name}</strong><small>{person.department ?? "FUTO Life member"}</small></span>
            {relationshipStatus?.status === "pending" ? <small>{relationshipStatus.requester_id === user?.id ? "Request sent" : "Request received"}</small> : <button className="community-primary" disabled={busy === person.id} onClick={() => void sendRequest(person)}>{busy === person.id ? "Sending…" : "Add friend"}</button>}
            <Link className="community-secondary" href={`/chats/friends/${person.id}`}>View</Link>
          </div>;
        })}
      </>}
    </section>}
  </main>;
}
