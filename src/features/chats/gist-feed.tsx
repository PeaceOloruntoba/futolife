"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { Avatar, CampusBrand, CommunityHeading } from "@/features/community/ui";
import { useLocalState } from "@/features/community/local-state";
import { ChatTabs } from "./chat-screen";

type Post = { id: string; author: string; text: string; likes: number; liked?: boolean; comments: string[]; image?: boolean };
const samplePosts: Post[] = [{ id: "library", author: "Amaka Eze", text: "Library steps at 7:45? Let’s walk in together for night class.", likes: 18, comments: ["See you there!", "I’ll bring my notes.", "Count me in.", "Meet at the steps."], image: true }];

export function GistFeed() {
  const [posts, setPosts] = useLocalState("futolife:gist", samplePosts);
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  function publish(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    setPosts(old => [{ id: crypto.randomUUID(), author: "You", text: draft.trim(), likes: 0, comments: [] }, ...old]);
    setDraft("");
  }
  function addComment(event: FormEvent, id: string) {
    event.preventDefault();
    if (!comment.trim()) return;
    setPosts(old => old.map(post => post.id === id ? { ...post, comments: [...post.comments, comment.trim()] } : post));
    setComment("");
  }
  return <main className="community-page gist-page">
    <CampusBrand /><CommunityHeading eyebrow="04  /  Campus community" title="Gist feed" action={<ChatTabs gist />} />
    <div className="gist-column">
      <form className="community-card gist-compose" onSubmit={publish}>
        <Avatar size={40} /><textarea aria-label="Write a gist" placeholder="What’s happening on campus?" value={draft} onChange={e => setDraft(e.target.value)} />
        <button className="community-primary" type="submit">Post gist →</button>
      </form>
      {posts.map(post => <article className="community-card gist-post" key={post.id}>
        <div className="gist-author"><Avatar name={post.author} size={44} /><span><strong>{post.author}</strong><small>SEET  /  {post.id === "library" ? "20 min ago" : "Just now"}</small></span></div>
        <p>{post.text}</p>
        {post.image && <Image className="gist-image" src="/images/library-campus.svg" width={1200} height={650} alt="Illustration of the campus library" />}
        <div className="gist-actions">
          <button className="community-secondary" aria-pressed={Boolean(post.liked)} onClick={() => setPosts(old => old.map(p => p.id === post.id ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) } : p))}>♥  {post.likes}</button>
          <button className="community-secondary" onClick={() => setOpen(open === post.id ? null : post.id)}>▤  {post.comments.length} replies</button>
        </div>
        {open === post.id && <div className="gist-comments">{post.comments.map((text, index) => <p key={index}>{text}</p>)}
          <form onSubmit={event => addComment(event, post.id)}><input aria-label="Write a reply" placeholder="Write a reply…" value={comment} onChange={e => setComment(e.target.value)} /><button className="community-primary">Reply</button></form>
        </div>}
      </article>)}
    </div>
  </main>;
}
