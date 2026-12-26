"use client";


import { LoadingState } from "@/components/loading-state";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Avatar, CampusBrand, CommunityHeading } from "@/features/community/ui";
import { createClient } from "@/lib/supabase/client";
import { useCommunityUser } from "./use-community-user";
import { ChatTabs } from "./chat-screen";

type Profile = { id: string; display_name: string; avatar_url: string | null };
type Comment = { id: string; post_id: string; author_id: string; body: string; created_at: string; author?: Profile };
type Post = { id: string; author_id: string; body: string; image_url: string | null; created_at: string; author?: Profile; tagged_profile_ids: string[]; tagged_names: string[]; hashtags: string[]; reaction_profile_ids: string[]; comments: Comment[] };
type ReportReason = "spam" | "harassment" | "hate_or_abuse" | "sexual_content" | "violence" | "false_information" | "other";
const reportReasons: ReportReason[] = ["spam", "harassment", "hate_or_abuse", "sexual_content", "violence", "false_information", "other"];
function hashtags(body: string) { return [...new Set((body.match(/#[\p{L}\p{N}_]{1,32}/gu) ?? []).map(tag => tag.slice(1).toLowerCase()))]; }

export function GistFeed() {
  const { user, loading: authLoading } = useCommunityUser();
  const [posts, setPosts] = useState<Post[]>([]);
  const [friends, setFriends] = useState<Profile[]>([]);
  const [reported, setReported] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [image, setImage] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [options, setOptions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    try {
      const supabase = createClient();
      const [{ data: rows, error: postsError }, { data: friendships, error: friendsError }] = await Promise.all([
        supabase.from("posts").select("id,author_id,body,image_url,created_at").order("created_at", { ascending: false }).limit(60),
        supabase.from("friendships").select("requester_id,addressee_id").eq("status", "accepted").or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`),
      ]);
      if (postsError) throw postsError;
      if (friendsError) throw friendsError;
      const base = (rows ?? []) as Omit<Post, "author" | "tagged_profile_ids" | "tagged_names" | "hashtags" | "reaction_profile_ids" | "comments">[];
      const ids = base.map(post => post.id);
      const friendIds = [...new Set((friendships ?? []).map(row => row.requester_id === user.id ? row.addressee_id : row.requester_id))];
      const [friendRows, commentRows, reactionRows, tagRows, hashtagRows, reportRows] = await Promise.all([
        friendIds.length ? supabase.from("profiles").select("id,display_name,avatar_url").in("id", friendIds) : Promise.resolve({ data: [], error: null }),
        ids.length ? supabase.from("post_comments").select("id,post_id,author_id,body,created_at").in("post_id", ids).order("created_at", { ascending: true }) : Promise.resolve({ data: [], error: null }),
        ids.length ? supabase.from("post_reactions").select("post_id,profile_id").in("post_id", ids) : Promise.resolve({ data: [], error: null }),
        ids.length ? supabase.from("post_tags").select("post_id,profile_id").in("post_id", ids) : Promise.resolve({ data: [], error: null }),
        ids.length ? supabase.from("post_hashtags").select("post_id,hashtag").in("post_id", ids) : Promise.resolve({ data: [], error: null }),
        ids.length ? supabase.from("post_reports").select("post_key").eq("reporter_id", user.id).in("post_key", ids) : Promise.resolve({ data: [], error: null }),
      ]);
      for (const result of [friendRows, commentRows, reactionRows, tagRows, hashtagRows]) if (result.error) throw result.error;
      const comments = (commentRows.data ?? []) as Comment[];
      const peopleIds = [...new Set([...base.map(post => post.author_id), ...comments.map(comment => comment.author_id), ...(tagRows.data ?? []).map(row => row.profile_id)])];
      const { data: people, error: peopleError } = peopleIds.length ? await supabase.from("profiles").select("id,display_name,avatar_url").in("id", peopleIds) : { data: [], error: null };
      if (peopleError) throw peopleError;
      const byId = new Map(((people ?? []) as Profile[]).map(person => [person.id, person]));
      setFriends((friendRows.data ?? []) as Profile[]);
      setReported((reportRows.data ?? []).map(row => row.post_key));
      setPosts(base.map(post => ({
        ...post, author: byId.get(post.author_id),
        comments: comments.filter(comment => comment.post_id === post.id).map(comment => ({ ...comment, author: byId.get(comment.author_id) })),
        reaction_profile_ids: (reactionRows.data ?? []).filter(row => row.post_id === post.id).map(row => row.profile_id),
        tagged_profile_ids: (tagRows.data ?? []).filter(row => row.post_id === post.id).map(row => row.profile_id),
        tagged_names: (tagRows.data ?? []).filter(row => row.post_id === post.id).map(row => byId.get(row.profile_id)?.display_name ?? "a friend"),
        hashtags: (hashtagRows.data ?? []).filter(row => row.post_id === post.id).map(row => row.hashtag),
      })));
      setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load the community feed."); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { if (!authLoading) void load(); }, [authLoading, load]);
  useEffect(() => {
    if (!user) return;
    const timer = window.setInterval(() => void load(), 15000);
    return () => window.clearInterval(timer);
  }, [user, load]);

  async function publish(event: FormEvent) {
    event.preventDefault();
    if (!user || !body.trim() || busy) return;
    setBusy(true); setError("");
    try {
      const supabase = createClient();
      const { data: post, error: postError } = await supabase.from("posts").insert({ author_id: user.id, body: body.trim(), image_url: image.trim() || null }).select("id").single();
      if (postError || !post) throw postError ?? new Error("Could not publish this post.");
      const tagsToSave = tags.map(profile_id => ({ post_id: post.id, profile_id }));
      const hashtagsToSave = hashtags(body).map(hashtag => ({ post_id: post.id, hashtag }));
      const results = await Promise.all([
        tagsToSave.length ? supabase.from("post_tags").insert(tagsToSave) : Promise.resolve({ error: null }),
        hashtagsToSave.length ? supabase.from("post_hashtags").insert(hashtagsToSave) : Promise.resolve({ error: null }),
      ]);
      const partialError = results.find(result => result.error)?.error;
      if (partialError) setError(`Post published, but some tags could not be saved: ${partialError.message}`);
      setBody(""); setImage(""); setTags([]); setOptions(false);
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not publish your post."); }
    finally { setBusy(false); }
  }

  async function toggleReaction(post: Post) {
    if (!user) return;
    const exists = post.reaction_profile_ids.includes(user.id);
    const supabase = createClient();
    const result = exists
      ? await supabase.from("post_reactions").delete().eq("post_id", post.id).eq("profile_id", user.id)
      : await supabase.from("post_reactions").insert({ post_id: post.id, profile_id: user.id });
    if (result.error) setError(result.error.message); else await load();
  }
  async function addComment(event: FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const comment = String(form.get("comment") ?? "").trim();
    if (!user || !comment) return;
    const { error: commentError } = await createClient().from("post_comments").insert({ post_id: postId, author_id: user.id, body: comment });
    if (commentError) setError(commentError.message); else { element.reset(); await load(); }
  }
  async function report(event: FormEvent<HTMLFormElement>, post: Post) {
    event.preventDefault();
    if (!user) return;
    const form = new FormData(event.currentTarget);
    const reason = String(form.get("reason")) as ReportReason;
    const details = String(form.get("details") ?? "").trim();
    const { error: reportError } = await createClient().from("post_reports").insert({ post_id: post.id, post_key: post.id, post_author_id: post.author_id, post_snapshot: post.body, reporter_id: user.id, reason, details: details || null });
    if (reportError) setError(reportError.message); else await load();
  }

  return <main className="community-page gist-page"><CampusBrand />
    <CommunityHeading eyebrow="04 / Campus community" title="Gist feed" action={<ChatTabs gist />} />
    {error && <p className="community-card gist-error" role="alert">{error}</p>}
    <div className="gist-column">
      <form className="community-card gist-compose" onSubmit={publish}>
        <Avatar name={user?.user_metadata.display_name ?? "Chinenye"} size={40} /><textarea aria-label="Write a gist" placeholder="What’s happening on campus?" maxLength={2000} required value={body} onChange={event => setBody(event.target.value)} />
        <div className="compose-options"><button type="button" className="community-secondary" onClick={() => setOptions(!options)}>＋ Add image or tags</button></div>
        {options && <div className="post-options"><label>Image URL<input type="url" value={image} onChange={event => setImage(event.target.value)} placeholder="https://…" /></label>
          <fieldset><legend>Tag friends</legend>{friends.map(person => <label key={person.id}><input type="checkbox" checked={tags.includes(person.id)} onChange={() => setTags(old => old.includes(person.id) ? old.filter(id => id !== person.id) : [...old, person.id])} /> {person.display_name}</label>)}{!friends.length && <small>Add friends before tagging them.</small>}</fieldset>
        </div>}
        <button className="community-primary" type="submit" disabled={busy || !body.trim()}>{busy ? "Posting…" : "Post gist →"}</button>
      </form>
      {loading ? <LoadingState label="Loading community posts" /> : posts.length ? posts.map(post => <PostCard key={post.id} post={post} userId={user?.id ?? ""} reported={reported.includes(post.id)} onReact={() => void toggleReaction(post)} onComment={event => addComment(event, post.id)} onReport={event => report(event, post)} />) : <p className="community-card">No posts are visible yet. Share the first update with your friends.</p>}
    </div>
  </main>;
}

function PostCard({ post, userId, reported, onReact, onComment, onReport }: { post: Post; userId: string; reported: boolean; onReact: () => void; onComment: (event: FormEvent<HTMLFormElement>) => void; onReport: (event: FormEvent<HTMLFormElement>) => void }) {
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const liked = post.reaction_profile_ids.includes(userId);
  return <article className="community-card gist-post">
    <div className="gist-author"><Link className="gist-author-profile" href={`/chats/friends/${post.author_id}`}><Avatar name={post.author?.display_name} avatarUrl={post.author?.avatar_url} size={44} /><span><strong>{post.author?.display_name ?? "Campus member"}</strong><small>Campus community / Post</small></span></Link>
      {post.author_id !== userId && <button className="post-report" type="button" disabled={reported} onClick={() => setReporting(!reporting)}>{reported ? "Reported" : reporting ? "Cancel report" : "Report"}</button>}</div>
    <p>{post.body}</p>
    {post.tagged_names.length > 0 && <p className="post-tags">With {post.tagged_names.join(", ")}</p>}
    {post.hashtags.length > 0 && <p className="post-tags">{post.hashtags.map(tag => "#" + tag).join("  ")}</p>}
    {post.image_url && <Image className="gist-image" src={post.image_url} width={1200} height={650} unoptimized alt="Post attachment" />}
    <div className="gist-actions"><button className="community-secondary" aria-pressed={liked} onClick={onReact}>♥ {post.reaction_profile_ids.length}</button><button className="community-secondary" onClick={() => setOpen(!open)}>▤ {post.comments.length} replies</button></div>
    {open && <div className="gist-comments">{post.comments.map(comment => <p key={comment.id}><strong>{comment.author?.display_name ?? "Campus member"}</strong> · {comment.body}</p>)}
      <form onSubmit={onComment}><input name="comment" aria-label="Write a reply" placeholder="Write a reply…" maxLength={1000} required /><button className="community-primary">Reply</button></form>
    </div>}
    {reporting && <form className="report-form" onSubmit={onReport}><label>Reason<select name="reason" defaultValue="spam">{reportReasons.map(reason => <option key={reason} value={reason}>{reason.replaceAll("_", " ")}</option>)}</select></label>
      <label>Details (optional)<textarea name="details" maxLength={1000} /></label><button className="community-primary">Submit report</button></form>}
  </article>;
}
