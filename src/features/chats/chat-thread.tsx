"use client";

import { useState } from "react";
import Image from "next/image";
import { Avatar } from "@/features/community/ui";
import { useLocalState } from "@/features/community/local-state";
import { initialMessages, messageTime, type Message } from "./chat-data";

function VoiceNote() {
  const [playing, setPlaying] = useState(false);
  function play() {
    if (!("speechSynthesis" in window)) return;
    if (playing) { window.speechSynthesis.cancel(); setPlaying(false); return; }
    const speech = new SpeechSynthesisUtterance("Meet at the library for revision tonight.");
    speech.onend = () => setPlaying(false);
    speech.onerror = () => setPlaying(false);
    window.speechSynthesis.speak(speech);
    setPlaying(true);
  }
  return <button className="voice-note" type="button" onClick={play} aria-label={playing ? "Stop sample voice note" : "Play sample voice note"}>
    <span>{playing ? "Ⅱ" : "▶"}</span><span className="voice-wave" aria-hidden="true">{Array.from({ length: 25 }, (_, i) => <i key={i} style={{ height: 5 + (i * 7 % 18) }} />)}</span><strong>0:14</strong>
  </button>;
}

export function ChatThread({ conversation }: { conversation: string }) {
  const [messages, setMessages] = useLocalState<Message[]>(`futolife:chat:${conversation}`, conversation === "seet-27" ? initialMessages : []);
  const [draft, setDraft] = useState("");
  function send(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    setMessages(previous => [...previous, { id: crypto.randomUUID(), text: draft.trim(), own: true, time: messageTime() }]);
    setDraft("");
  }
  return <>
    <div className="thread-messages">
      {messages.map(message => <div key={message.id} className={`thread-message ${message.own ? "own" : ""}`}>
        {!message.own && <Avatar name="Amaka" size={36} />}
        <div className="message-wrap"><div className="message-bubble"><small>{message.own ? "You" : "Amaka Eze"}  •  {message.time}</small><p>{message.text}</p></div>
          {message.likes !== undefined && <button className="message-like" aria-pressed={Boolean(message.liked)} onClick={() => setMessages(old => old.map(m => m.id === message.id ? { ...m, liked: !m.liked, likes: (m.likes ?? 0) + (m.liked ? -1 : 1) } : m))}>♥  {message.likes}</button>}</div>
      </div>)}
      {conversation === "seet-27" && <>
        <VoiceNote />
        <figure className="thread-image"><Image src="/images/library-campus.svg" width={1200} height={650} alt="Illustration of the campus library" /><figcaption>Main Library meetup spot</figcaption></figure>
      </>}
    </div>
    <form className="chat-compose" onSubmit={send}>
      <button type="button" aria-label="Insert greeting" onClick={() => setDraft(old => old ? `${old} 👋` : "👋")}>＋</button>
      <input aria-label="Write a message" placeholder="Write a message..." value={draft} onChange={event => setDraft(event.target.value)} />
      <button className="community-primary" type="submit">Send</button>
    </form>
  </>;
}
