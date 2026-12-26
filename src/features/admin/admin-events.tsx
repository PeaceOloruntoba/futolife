"use client";

import { useState, type FormEvent } from "react";
import { eventDate, useCampusEvents, type CampusEvent } from "@/features/activities/event-data";

export function AdminEvents() {
  const [events, setEvents] = useCampusEvents();
  const [editing, setEditing] = useState<CampusEvent | null>(null);
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setEvents(old => [editing, ...old.filter(e => e.id !== editing.id)]);
    setEditing(null);
  }
  return <section className="admin-section">
    <div className="admin-heading"><div><p className="community-kicker">Campus activities</p><h1>Event previews</h1></div>
      <button className="community-primary" onClick={() => setEditing({ id: crypto.randomUUID(), title: "", description: "", location: "", category: "Study", starts_at: "2027-01-14T19:30:00+01:00", status: "draft" })}>＋ New event</button></div>
    <p className="settings-hint">The existing schema has activity logs. Event management is a local UI preview.</p>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Event</th><th>Starts</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{events.map(e => <tr key={e.id}><td>{e.title}<small>{e.location}</small></td><td>{eventDate(e.starts_at)}</td><td>{e.status}</td>
        <td><div className="table-actions"><button onClick={() => setEditing(e)}>Edit</button>
          {e.status === "draft" && <button onClick={() => setEvents(old => old.map(x => x.id === e.id ? { ...x, status: "reviewed" } : x))}>Mark reviewed</button>}
          {e.status === "reviewed" && <button onClick={() => setEvents(old => old.map(x => x.id === e.id ? { ...x, status: "published" } : x))}>Publish preview</button>}
        </div></td></tr>)}</tbody></table></div>
    {editing && <div className="admin-modal-backdrop"><section className="admin-modal" role="dialog" aria-modal="true" aria-label="Event editor">
      <h2>Event details</h2><form className="content-editor" onSubmit={save}>
        {(["title","location","category"] as const).map(key => <label className="editor-field" key={key}><span>{key}</span>
          <input required value={editing[key]} onChange={e => setEditing({ ...editing, [key]: e.target.value, status: "draft" })} /></label>)}
        <label className="editor-field"><span>Starts (WAT)</span><input required type="datetime-local" value={editing.starts_at.slice(0,16)}
          onChange={e => setEditing({ ...editing, starts_at: e.target.value + ":00+01:00", status: "draft" })} /></label>
        <label className="editor-field"><span>Description</span><textarea required value={editing.description} onChange={e => setEditing({ ...editing, description: e.target.value, status: "draft" })} /></label>
        <div className="editor-actions"><button type="button" className="community-secondary" onClick={() => setEditing(null)}>Cancel</button>
          <button className="community-primary">Save draft</button></div>
      </form>
    </section></div>}
  </section>;
}
