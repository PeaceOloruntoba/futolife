"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { Avatar } from "@/features/community/ui";
import { createClient } from "@/lib/supabase/client";
import { useCommunityUser } from "./use-community-user";
import { dispatchNotificationPush } from "@/lib/notifications/dispatch-client";

type Profile = { id: string; display_name: string; avatar_url: string | null };
type Reaction = { message_id: string; profile_id: string; reaction: string };
type Message = { id: string; sender_id: string; body: string; created_at: string; edited_at: string | null; is_deleted: boolean; reply_to_id: string | null; message_kind: "text" | "image" | "video" | "document" | "voice"; attachment_bucket: string | null; attachment_path: string | null; attachment_name: string | null; attachment_url?: string; author?: Profile; reactions: Reaction[] };
const reactionChoices = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

function messageTime(value: string) {
  return new Date(value).toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" });
}

export function ChatThread({ conversation }: { conversation: string }) {
  const { user } = useCommunityUser();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [error, setError] = useState("");
  const signedUrls = useRef(new Map<string, { url: string; expiresAt: number }>());

  const loadMessages = useCallback(async (showLoading = false) => {
    if (!user) return;
    if (showLoading) setLoading(true);
    try {
      const supabase = createClient();
      const { data: rows, error: messagesError } = await supabase.from("messages")
        .select("id,sender_id,body,created_at,edited_at,is_deleted,reply_to_id,message_kind,attachment_bucket,attachment_path,attachment_name")
        .eq("conversation_id", conversation).order("created_at", { ascending: true }).limit(300);
      if (messagesError) throw messagesError;
      const allRows = (rows ?? []) as Omit<Message, "author" | "reactions">[];
      const allIds = allRows.map(row => row.id);
      const { data: hiddenRows, error: hiddenError } = allIds.length ? await supabase.from("message_hidden_for_profiles").select("message_id").eq("conversation_id", conversation).eq("profile_id", user.id).in("message_id", allIds) : { data: [], error: null };
      if (hiddenError) throw hiddenError;
      const hiddenIds = new Set((hiddenRows ?? []).map(row => row.message_id));
      const base = allRows.filter(row => !hiddenIds.has(row.id));
      const ids = base.map(row => row.id);
      const profileIds = [...new Set(base.map(row => row.sender_id))];
      const [{ data: profiles, error: profilesError }, { data: reactionRows, error: reactionsError }] = await Promise.all([
        profileIds.length ? supabase.from("profiles").select("id,display_name,avatar_url").in("id", profileIds) : Promise.resolve({ data: [], error: null }),
        ids.length ? supabase.from("message_reactions").select("message_id,profile_id,reaction").in("message_id", ids) : Promise.resolve({ data: [], error: null }),
      ]);
      if (profilesError) throw profilesError;
      if (reactionsError) throw reactionsError;
      const byId = new Map(((profiles ?? []) as Profile[]).map(person => [person.id, person]));
      const next = base.map(row => ({ ...row, author: byId.get(row.sender_id), reactions: (reactionRows ?? []).filter(reaction => reaction.message_id === row.id) as Reaction[] }));
      const withUrls = await Promise.all(next.map(async message => {
        if (!message.attachment_bucket || !message.attachment_path) return message;
        const key = `${message.attachment_bucket}/${message.attachment_path}`;
        const cached = signedUrls.current.get(key);
        if (cached && cached.expiresAt > Date.now() + 60_000) return { ...message, attachment_url: cached.url };
        const { data } = await supabase.storage.from(message.attachment_bucket).createSignedUrl(message.attachment_path, 3600);
        if (data?.signedUrl) signedUrls.current.set(key, { url: data.signedUrl, expiresAt: Date.now() + 3_600_000 });
        return { ...message, attachment_url: data?.signedUrl };
      }));
      setMessages(withUrls);
      if (ids.length) {
        const { data: reads } = await supabase.from("message_reads").select("message_id").eq("profile_id", user.id).in("message_id", ids);
        const readIds = new Set((reads ?? []).map(row => row.message_id));
        const unread = base.filter(row => row.sender_id !== user.id && !readIds.has(row.id)).map(row => ({ message_id: row.id, profile_id: user.id }));
        if (unread.length) await supabase.from("message_reads").upsert(unread, { onConflict: "message_id,profile_id" });
      }
      setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load messages."); }
    finally { if (showLoading) setLoading(false); }
  }, [conversation, user]);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    void loadMessages(true);
    const timer = window.setInterval(() => void loadMessages(false), 7000);
    const supabase = createClient();
    const channel = supabase.channel(`conversation:${conversation}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversation}` }, () => { void loadMessages(false); })
      .on("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, () => { void loadMessages(false); })
      .subscribe();
    return () => { window.clearInterval(timer); void supabase.removeChannel(channel); };
  }, [conversation, user, loadMessages]);

  async function send(event: FormEvent) {
    event.preventDefault();
    const body = draft.trim() || file?.name || "";
    if ((!body && !file) || !user || busy) return;
    setBusy(true); setError("");
    const supabase = createClient();
    let attachment: Record<string, string | number> = { message_kind: "text" };
    let uploaded: { bucket: string; path: string } | null = null;
    try {
      if (file) {
        const imageTypes = ["image/png", "image/jpeg", "image/gif", "image/webp"];
        const documentTypes = ["application/pdf", "text/plain", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"];
        const isImage = imageTypes.includes(file.type);
        const isVideo = ["video/mp4", "video/webm", "video/quicktime"].includes(file.type);
        const isVoice = ["audio/mpeg", "audio/mp4", "audio/wav", "audio/webm", "audio/ogg"].includes(file.type);
        if (!isImage && !isVideo && !isVoice && !documentTypes.includes(file.type)) throw new Error("Choose an image, audio/video file, PDF, Word, PowerPoint, spreadsheet, or text file.");
        if (file.size < 1 || file.size > (isImage ? 10 : 25) * 1024 * 1024) throw new Error(isImage ? "Images must be 10 MB or smaller." : "Attachments must be 25 MB or smaller.");
        const messageKind = isImage ? "image" : isVideo ? "video" : isVoice ? "voice" : "document";
        const bucket = isImage ? "chat-images" : "chat-attachments";
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 150) || "attachment";
        const path = `${user.id}/${conversation}/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
        if (uploadError) throw uploadError;
        uploaded = { bucket, path };
        attachment = { message_kind: messageKind, attachment_bucket: bucket, attachment_path: path, attachment_name: file.name, attachment_size: file.size, attachment_mime: file.type || "application/octet-stream" };
      }
      const { data: sentMessage, error: sendError } = await supabase.from("messages").insert({ conversation_id: conversation, sender_id: user.id, body, reply_to_id: replyTo?.id ?? null, ...attachment }).select("id").single();
      if (sendError) throw sendError;
      if (sentMessage) void dispatchNotificationPush("message", sentMessage.id);
      setDraft(""); setFile(null); setReplyTo(null); await loadMessages(false);
    } catch (cause) {
      if (uploaded) await supabase.storage.from(uploaded.bucket).remove([uploaded.path]);
      setError(cause instanceof Error ? cause.message : "Could not send this message.");
    }
    setBusy(false);
  }
  async function react(message: Message, reaction: string) {
    if (!user) return;
    const existing = message.reactions.find(item => item.profile_id === user.id);
    const supabase = createClient();
    const result = existing?.reaction === reaction
      ? await supabase.from("message_reactions").delete().eq("message_id", message.id).eq("profile_id", user.id)
      : await supabase.from("message_reactions").upsert({ message_id: message.id, profile_id: user.id, reaction }, { onConflict: "message_id,profile_id" });
    if (result.error) setError(result.error.message); else await loadMessages(false);
  }
  async function remove(message: Message) {
    if (!user || message.sender_id !== user.id) return;
    const { error: deleteError } = await createClient().from("messages").update({ is_deleted: true }).eq("id", message.id).eq("sender_id", user.id);
    if (deleteError) setError(deleteError.message); else await loadMessages(false);
  }
  async function edit(message: Message) {
    const body = editDraft.trim();
    if (!body || !user || message.sender_id !== user.id) return;
    const { error: editError } = await createClient().from("messages").update({ body, edited_at: new Date().toISOString() }).eq("id", message.id).eq("sender_id", user.id);
    if (editError) setError(editError.message); else { setEditing(null); await loadMessages(false); }
  }
  async function hide(message: Message) {
    if (!user) return;
    const { error: hideError } = await createClient().from("message_hidden_for_profiles").upsert({ message_id: message.id, conversation_id: conversation, profile_id: user.id }, { onConflict: "message_id,profile_id" });
    if (hideError) setError(hideError.message); else setMessages(old => old.filter(item => item.id !== message.id));
  }

  const messageById = new Map(messages.map(message => [message.id, message]));
  return <>
    <div className="thread-messages" aria-live="polite">
      {loading && <p role="status">Loading messages…</p>}
      {!loading && !messages.length && <p className="chat-empty-note">No messages yet. Start the conversation.</p>}
      {messages.map(message => {
        const own = message.sender_id === user?.id;
        const counts = reactionChoices.map(reaction => ({ reaction, count: message.reactions.filter(item => item.reaction === reaction).length, selected: message.reactions.some(item => item.profile_id === user?.id && item.reaction === reaction) })).filter(item => item.count);
        const parent = message.reply_to_id ? messageById.get(message.reply_to_id) : undefined;
        return <div key={message.id} className={`thread-message ${own ? "own" : ""}`}>
          {!own && <Avatar name={message.author?.display_name} avatarUrl={message.author?.avatar_url} size={36} />}
          <div className="message-wrap"><div className="message-bubble"><small>{own ? "You" : message.author?.display_name ?? "Campus member"} · {messageTime(message.created_at)}</small>
            {parent && <p className="reply-context">Replying to {parent.author?.display_name ?? "a message"}: {parent.is_deleted ? "Message deleted" : parent.body}</p>}
            {editing === message.id ? <form className="message-edit-form" onSubmit={event => { event.preventDefault(); void edit(message); }}><input value={editDraft} maxLength={4000} onChange={event => setEditDraft(event.target.value)} /><button className="community-primary">Save</button><button className="message-action" type="button" onClick={() => setEditing(null)}>Cancel</button></form> : <p>{message.is_deleted ? "This message was deleted" : message.message_kind === "text" ? message.body : message.attachment_name ?? message.body}{message.edited_at && !message.is_deleted ? <small className="edited-label"> (edited)</small> : null}</p>}
            {!message.is_deleted && message.attachment_url && message.message_kind === "image" && <Image className="message-attachment-image" src={message.attachment_url} alt={message.attachment_name ?? "Chat attachment"} width={720} height={480} unoptimized />}
            {!message.is_deleted && message.attachment_url && message.message_kind === "video" && <video className="message-attachment-media" controls src={message.attachment_url} />}
            {!message.is_deleted && message.attachment_url && message.message_kind === "voice" && <audio controls src={message.attachment_url} />}
            {!message.is_deleted && message.attachment_url && message.message_kind === "document" && <a className="message-attachment-link" href={message.attachment_url} target="_blank" rel="noreferrer">Open attachment ↗</a>}
          </div>
            {!message.is_deleted && <div className="message-tools">
              {counts.map(item => <button key={item.reaction} className="message-like" type="button" aria-pressed={item.selected} onClick={() => void react(message, item.reaction)}>{item.reaction} {item.count}</button>)}
              <select aria-label="React to message" value="" onChange={event => { if (event.target.value) void react(message, event.target.value); }}><option value="">React</option>{reactionChoices.map(reaction => <option key={reaction}>{reaction}</option>)}</select>
              <button type="button" className="message-action" onClick={() => setReplyTo(message)}>Reply</button>
              {own && <><button type="button" className="message-action" onClick={() => { setEditing(message.id); setEditDraft(message.body); }}>Edit</button><button type="button" className="message-action" onClick={() => void remove(message)}>Delete</button></>}
              <button type="button" className="message-action" onClick={() => void hide(message)}>Hide for me</button>
            </div>}
          </div>
        </div>;
      })}
    </div>
    {error && <p role="alert" className="chat-error">{error}</p>}
    {replyTo && <div className="reply-compose"><span>Replying to {replyTo.author?.display_name ?? "message"}: {replyTo.body}</span><button type="button" onClick={() => setReplyTo(null)}>×</button></div>}
    <form className="chat-compose" onSubmit={send}>
      <button type="button" aria-label="Insert greeting" onClick={() => setDraft(old => old ? `${old} 👋` : "👋")}>＋</button>
      <input aria-label="Write a message" placeholder="Write a message…" maxLength={4000} value={draft} onChange={event => setDraft(event.target.value)} />
      <label className="chat-attach-button" title="Attach a file">📎<input type="file" accept="image/png,image/jpeg,image/gif,image/webp,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/mp4,audio/wav,audio/webm,audio/ogg,application/pdf,text/plain,.doc,.docx,.ppt,.pptx,.xls,.xlsx" aria-label="Attach a file" onChange={event => setFile(event.target.files?.[0] ?? null)} /></label>
      <button className="community-primary" type="submit" disabled={busy || (!draft.trim() && !file)}>{busy ? "Sending…" : "Send"}</button>
    </form>
    {file && <div className="chat-file-selection">{file.name}<button type="button" onClick={() => setFile(null)}>Remove</button></div>}
  </>;
}
