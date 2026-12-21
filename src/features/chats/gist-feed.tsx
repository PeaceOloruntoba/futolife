"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Avatar, CampusBrand, CommunityHeading } from "@/features/community/ui";
import { useLocalState } from "@/features/community/local-state";
import { ChatTabs } from "./chat-screen";

type Comment = { id: string; post_id: string; author_id: string; body: string; created_at: string };
type Post = {
  id: string; author_id: string; body: string; image_url: string | null; created_at: string;
  tagged_profile_ids: string[]; hashtags: string[]; reaction_profile_ids: string[]; comments: Comment[];
};
type Report = { id: string; post_id: string; post_snapshot: string; reason: string; details: string; status: "pending" | "reviewed" | "dismissed"; created_at: string };
const people: Record<string, string> = { me: "You", amaka: "Amaka Eze", tobi: "Tobi Adeyemi", emeka: "Emeka Nwosu" };
const sample: Post[] = [{
  id: "library", author_id: "amaka", body: "Library steps at 7:45? Let’s walk in together for night class.",
  image_url: "/images/library-campus.svg", created_at: "2026-12-18T18:00:00Z", tagged_profile_ids: [],
  hashtags: ["campus"], reaction_profile_ids: Array.from({ length: 18 }, (_, i) => `sample-${i}`),
  comments: ["See you there!", "I’ll bring my notes.", "Count me in.", "Meet at the steps."].map((body, i) =>
    ({ id: `comment-${i}`, post_id: "library", author_id: "tobi", body, created_at: "2026-12-18T18:10:00Z" })),
}];
const reportReasons = ["spam", "harassment", "hate_or_abuse", "sexual_content", "violence", "false_information", "other"];
export function usePostReports() { return useLocalState<Report[]>("futolife:preview:post-reports", []); }
export function usePreviewPosts() { return useLocalState<Post[]>("futolife:preview:posts", sample); }
function hashtags(body: string) { return [...new Set((body.match(/#[\p{L}\p{N}_]{1,32}/gu) ?? []).map(tag => tag.slice(1).toLowerCase()))]; }

function PostCard({ post, onUpdate }: { post: Post; onUpdate: (post: Post) => void }) {
  const [, setReports] = usePostReports();
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [reported, setReported] = useState(false);
  const liked = post.reaction_profile_ids.includes("me");
  function addComment(event: FormEvent) {
    event.preventDefault();
    if (!comment.trim()) return;
    onUpdate({ ...post, comments: [...post.comments, { id: crypto.randomUUID(), post_id: post.id, author_id: "me", body: comment.trim(), created_at: new Date().toISOString() }] });
    setComment("");
  }
  function report(event: FormEvent) {
    event.preventDefault();
    setReports(old => [{ id: crypto.randomUUID(), post_id: post.id, post_snapshot: post.body, reason, details, status: "pending", created_at: new Date().toISOString() }, ...old]);
    setReporting(false); setReported(true);
  }
  return <article className="community-card gist-post">
    <div className="gist-author"><Avatar name={people[post.author_id]} size={44} /><span><strong>{people[post.author_id] ?? "Campus member"}</strong><small>Campus community / Post</small></span>
      {post.author_id !== "me" && <button className="post-report" onClick={() => setReporting(!reporting)}>{reported ? "Reported" : "Report"}</button>}</div>
    <p>{post.body}</p>
    {post.tagged_profile_ids.length > 0 && <p className="post-tags">With {post.tagged_profile_ids.map(id => people[id]).join(", ")}</p>}
    {post.hashtags.length > 0 && <p className="post-tags">{post.hashtags.map(tag => "#" + tag).join("  ")}</p>}
    {post.image_url && <Image className="gist-image" src={post.image_url} width={1200} height={650} unoptimized alt="Post attachment" />}
    <div className="gist-actions">
      <button className="community-secondary" aria-pressed={liked} onClick={() => onUpdate({ ...post, reaction_profile_ids: liked ? post.reaction_profile_ids.filter(id => id !== "me") : [...post.reaction_profile_ids, "me"] })}>♥ {post.reaction_profile_ids.length}</button>
      <button className="community-secondary" onClick={() => setOpen(!open)}>▤ {post.comments.length} replies</button>
    </div>
    {open && <div className="gist-comments">{post.comments.map(c => <p key={c.id}><strong>{people[c.author_id] ?? "Campus member"}</strong> · {c.body}</p>)}
      <form onSubmit={addComment}><input aria-label="Write a reply" placeholder="Write a reply…" maxLength={1000} value={comment} onChange={e => setComment(e.target.value)} /><button className="community-primary">Reply</button></form>
    </div>}
    {reporting && <form className="report-form" onSubmit={report}>
      <label>Reason<select value={reason} onChange={e => setReason(e.target.value)}>{reportReasons.map(r => <option key={r} value={r}>{r.replaceAll("_", " ")}</option>)}</select></label>
      <label>Details (optional)<textarea maxLength={1000} value={details} onChange={e => setDetails(e.target.value)} /></label>
      <button className="community-primary">Submit report</button>
    </form>}
  </article>;
}

export function GistFeed() {
  const [posts, setPosts] = usePreviewPosts();
  const [body, setBody] = useState("");
  const [image, setImage] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [options, setOptions] = useState(false);
  function publish(event: FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    setPosts(old => [{ id: crypto.randomUUID(), author_id: "me", body: body.trim(), image_url: image || null,
      created_at: new Date().toISOString(), tagged_profile_ids: tags, hashtags: hashtags(body), reaction_profile_ids: [], comments: [] }, ...old]);
    setBody(""); setImage(""); setTags([]); setOptions(false);
  }
  return <main className="community-page gist-page"><CampusBrand />
    <CommunityHeading eyebrow="04 / Campus community" title="Gist feed" action={<ChatTabs gist />} />
    <div className="gist-column">
      <form className="community-card gist-compose" onSubmit={publish}>
        <Avatar size={40} /><textarea aria-label="Write a gist" placeholder="What’s happening on campus?" maxLength={2000} required value={body} onChange={e => setBody(e.target.value)} />
        <div className="compose-options"><button type="button" className="community-secondary" onClick={() => setOptions(!options)}>＋ Add image or tags</button></div>
        {options && <div className="post-options"><label>Image URL<input type="url" value={image} onChange={e => setImage(e.target.value)} placeholder="https://…" /></label>
          <fieldset><legend>Tag friends</legend>{["amaka","tobi","emeka"].map(id => <label key={id}><input type="checkbox" checked={tags.includes(id)} onChange={() => setTags(old => old.includes(id) ? old.filter(t => t !== id) : [...old, id])} /> {people[id]}</label>)}</fieldset>
        </div>}
        <button className="community-primary" type="submit">Post gist →</button>
      </form>
      {posts.map(post => <PostCard key={post.id} post={post} onUpdate={updated => setPosts(old => old.map(p => p.id === updated.id ? updated : p))} />)}
    </div>
  </main>;
}
