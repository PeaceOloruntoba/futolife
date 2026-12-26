"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CampusBrand, CommunityHeading } from "@/features/community/ui";
import { createClient } from "@/lib/supabase/client";
import { DEPARTMENTS, LEVELS, roomError } from "./room-types";

export function CreateRoom() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [department, setDepartment] = useState("");
  const [customDepartment, setCustomDepartment] = useState("");
  const [level, setLevel] = useState("");
  const [capacity, setCapacity] = useState("10");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const { data, error: createError } = await createClient().rpc("create_study_room", {
        p_title: title.trim(), p_course_code: code.trim(),
        p_department: department === "__custom" ? customDepartment.trim() : department,
        p_level: Number(level), p_max_students: Number(capacity),
      });
      if (createError) throw createError;
      router.push(`/hub/rooms/${data}`);
    } catch (cause) { setError(roomError(cause, "Could not create the room.")); }
    finally { setBusy(false); }
  }
  return <main className="community-page hub-page hub-subpage">
    <CampusBrand /><CommunityHeading eyebrow="Night Library / Study rooms" title="Start a room"
      action={<Link className="community-secondary" href="/hub">← Night Library</Link>} />
    <form className="community-card squad-onboarding room-form" onSubmit={submit}>
      <label>Room title<input required minLength={2} maxLength={80} value={title} onChange={e => setTitle(e.target.value)} placeholder="What are you studying?" /></label>
      <label>Course code (optional)<input maxLength={20} value={code} onChange={e => setCode(e.target.value)} placeholder="e.g. CSC 301" /></label>
      <label>Department<select required value={department} onChange={e => setDepartment(e.target.value)}>
        <option value="">Select department</option>{DEPARTMENTS.map(item => <option key={item}>{item}</option>)}
        <option value="__custom">Other department</option>
      </select></label>
      {department === "__custom" && <label>Enter department<input required minLength={2} maxLength={80} value={customDepartment} onChange={e => setCustomDepartment(e.target.value)} /></label>}
      <label>Level<select required value={level} onChange={e => setLevel(e.target.value)}>
        <option value="">Select level</option>{LEVELS.map(item => <option key={item} value={item}>{item} level</option>)}
      </select></label>
      <label>Maximum students (including you)<input type="number" required min={2} max={100} value={capacity} onChange={e => setCapacity(e.target.value)} /></label>
      {error && <p role="alert" className="squad-error">{error}</p>}
      <button className="community-primary" disabled={busy}>{busy ? "Creating room…" : "Create room →"}</button>
    </form>
  </main>;
}
