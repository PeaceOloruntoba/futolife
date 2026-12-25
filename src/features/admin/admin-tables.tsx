"use client";


import { LoadingState } from "@/components/loading-state";
import { useEffect, useState, type FormEvent } from "react";
import { addActivity, useActivities } from "@/features/editorial/content-store";
import { useLocalState } from "@/features/community/local-state";
import { createClient } from "@/lib/supabase/client";
import { adminRoles, useAdminAssignments, useAdminProfiles, useCampusLocations, type CampusLocation, type AdminRole } from "./admin-data";
import { AdminEvents } from "./admin-events";

function AdminTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="admin-heading"><div><p className="community-kicker">{subtitle}</p><h1>{title}</h1></div></div>;
}
export function AdminUsers() {
  const [profiles, setProfiles] = useAdminProfiles();
  const [, setActivities] = useActivities();
  const [query, setQuery] = useState("");
  const [inviting, setInviting] = useState(false);
  const [email, setEmail] = useState("");
  const [invites, setInvites] = useLocalState<{ email: string; created_at: string }[]>("futolife:preview:invites", []);
  const [suspending, setSuspending] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  return <section className="admin-section"><AdminTitle title="Users" subtitle="Community directory" />
    <div className="admin-toolbar"><input aria-label="Search users" placeholder="Search name or department…" value={query} onChange={e => setQuery(e.target.value)} />
      <button className="community-primary" onClick={() => setInviting(true)}>＋ Invite user</button></div>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Name</th><th>Department</th><th>Type</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>{profiles.filter(p => (p.display_name + p.department).toLowerCase().includes(query.toLowerCase())).map(p => <tr key={p.id}>
        <td><strong>{p.display_name}</strong></td><td>{p.department || "—"}</td><td>{p.member_type}</td><td>{p.is_suspended ? <>Suspended<small>{p.suspension_reason}</small></> : "Active"}</td>
        <td><button className="table-button" onClick={() => {
          if (!p.is_suspended) { setSuspending(p.id); return; }
          setProfiles(old => old.map(row => row.id === p.id ? { ...row, is_suspended: false, suspension_reason: null } : row));
          addActivity(setActivities, "User restored", "profile", p.id);
        }}>{p.is_suspended ? "Restore" : "Suspend"}</button></td>
      </tr>)}</tbody></table></div>
    {invites.length > 0 && <div className="admin-panel"><h2>Invitation previews</h2>{invites.map((i, n) => <p key={n}>{i.email} · Prepared locally</p>)}</div>}
    {(inviting || suspending) && <div className="admin-modal-backdrop"><section className="admin-modal" role="dialog" aria-modal="true" aria-label={inviting ? "Invite user" : "Suspend user"}>
      <h2>{inviting ? "Prepare invitation" : "Suspend user"}</h2>
      <form className="content-editor" onSubmit={e => {
        e.preventDefault();
        if (inviting) { setInvites(old => [{ email, created_at: new Date().toISOString() }, ...old]); setEmail(""); setInviting(false); }
        else if (suspending) {
          setProfiles(old => old.map(p => p.id === suspending ? { ...p, is_suspended: true, suspension_reason: reason } : p));
          addActivity(setActivities, "User suspended", "profile", suspending); setSuspending(null); setReason("");
        }
      }}>
        {inviting ? <label className="editor-field"><span>Email</span><input required type="email" value={email} onChange={e => setEmail(e.target.value)} /></label> :
          <label className="editor-field"><span>Suspension reason</span><textarea required value={reason} onChange={e => setReason(e.target.value)} /></label>}
        <p className="settings-hint">This action updates the local preview only.</p>
        <div className="editor-actions"><button type="button" className="community-secondary" onClick={() => { setInviting(false); setSuspending(null); }}>Cancel</button>
          <button className="community-primary">{inviting ? "Prepare invite" : "Confirm suspension"}</button></div>
      </form></section></div>}
  </section>;
}

const emptyLocation: CampusLocation = { id: "", name: "", category: "academic", description: "", latitude: null, longitude: null, local_x: null, local_z: null, position_status: "unverified", evidence: [], image_url: null };
export function AdminCampus() {
  const [locations, setLocations] = useCampusLocations();
  const [, setActivities] = useActivities();
  const [editing, setEditing] = useState<CampusLocation | null>(null);
  const [error, setError] = useState("");
  const update = <K extends keyof CampusLocation>(key: K, value: CampusLocation[K]) => setEditing(old => old ? { ...old, [key]: value } : old);
  function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    if ((editing.latitude === null) !== (editing.longitude === null) || (editing.local_x === null) !== (editing.local_z === null)) {
      setError("Enter both coordinates in each pair."); return;
    }
    if (editing.position_status === "verified" && (!editing.evidence.length || (editing.latitude === null && editing.local_x === null))) {
      setError("Verified locations need coordinates and evidence."); return;
    }
    const clean = { ...editing, evidence: editing.evidence.map(e => e.trim()).filter(Boolean) };
    setLocations(old => [clean, ...old.filter(l => l.id !== editing.id)]);
    addActivity(setActivities, "Campus place saved", "campus", editing.id);
    setEditing(null); setError("");
  }
  return <section className="admin-section"><div className="admin-heading"><div><p className="community-kicker">Campus directory</p><h1>Campus data</h1></div>
    <button className="community-primary" onClick={() => setEditing({ ...emptyLocation, id: crypto.randomUUID() })}>＋ Add place</button></div>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Place</th><th>Category</th><th>Position status</th><th>Action</th></tr></thead>
      <tbody>{locations.map(l => <tr key={l.id}><td>{l.name}</td><td>{l.category}</td><td>{l.position_status}</td><td><button className="table-button" onClick={() => { setEditing(l); setError(""); }}>Edit</button></td></tr>)}</tbody></table></div>
    {editing && <div className="admin-modal-backdrop"><section className="admin-modal" role="dialog" aria-modal="true" aria-label="Edit campus place">
      <h2>Place details</h2><form className="content-editor" onSubmit={save}>
        {(["name", "category", "description", "image_url"] as const).map(key => <label className="editor-field" key={key}><span>{key.replaceAll("_", " ")}</span>
          <input required={key === "name" || key === "category"} value={editing[key] ?? ""} onChange={e => update(key, e.target.value)} /></label>)}
        <div className="editor-grid">{(["latitude", "longitude", "local_x", "local_z"] as const).map(key => <label className="editor-field" key={key}><span>{key}</span>
          <input type="number" step="any" value={editing[key] ?? ""} onChange={e => update(key, e.target.value === "" ? null : Number(e.target.value))} /></label>)}</div>
        <label className="editor-field"><span>Position status</span><select value={editing.position_status} onChange={e => update("position_status", e.target.value as CampusLocation["position_status"])}>
          {["unverified","provisional","verified"].map(s => <option key={s}>{s}</option>)}</select></label>
        <label className="editor-field"><span>Evidence references, one per line</span><textarea value={editing.evidence.join("\n")} onChange={e => update("evidence", e.target.value.split("\n"))} /></label>
        {error && <p role="alert">{error}</p>}<div className="editor-actions"><button type="button" className="community-secondary" onClick={() => setEditing(null)}>Cancel</button><button className="community-primary">Save place</button></div>
      </form></section></div>}
  </section>;
}

export function AdminCommunity() {
  const [reports, setReports] = useState<{ id: string; post_id: string | null; post_snapshot: string; reason: string; details: string | null; status: "pending" | "reviewed" | "dismissed" }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void createClient().from("post_reports").select("id,post_id,post_snapshot,reason,details,status,created_at").order("created_at", { ascending: false }).then(({ data, error: loadError }) => {
      if (!active) return;
      if (loadError) setError(loadError.message); else setReports((data ?? []) as typeof reports);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);
  async function review(id: string, status: "reviewed" | "dismissed") {
    const { error: reviewError } = await createClient().from("post_reports").update({ status, reviewed_at: new Date().toISOString() }).eq("id", id);
    if (reviewError) setError(reviewError.message); else setReports(old => old.map(row => row.id === id ? { ...row, status } : row));
  }
  async function removePost(postId: string) {
    const supabase = createClient();
    const reportIds = reports.filter(row => row.post_id === postId && row.status === "pending").map(row => row.id);
    const { error: deleteError } = await supabase.from("posts").delete().eq("id", postId);
    if (deleteError) { setError(deleteError.message); return; }
    const { error: updateError } = reportIds.length ? await supabase.from("post_reports").update({ status: "reviewed", reviewed_at: new Date().toISOString() }).in("id", reportIds) : { error: null };
    if (updateError) setError(updateError.message);
    setReports(old => old.map(row => row.post_id === postId ? { ...row, status: "reviewed" } : row));
    setRemoving(null);
  }
  return <section className="admin-section"><AdminTitle title="Community reports" subtitle="Moderation queue" />
    {error && <p role="alert">{error}</p>}
    {loading ? <LoadingState label="Loading reports" /> : reports.length === 0 ? <div className="admin-empty">No community reports yet.</div> :
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Post snapshot</th><th>Reason</th><th>Status</th><th>Review</th></tr></thead>
        <tbody>{reports.map(r => <tr key={r.id}><td>{r.post_snapshot}<small>{r.details}</small></td><td>{r.reason}</td><td>{r.status}</td><td>
          {r.status === "pending" && <div className="table-actions">{(["reviewed","dismissed"] as const).map(status => <button key={status} onClick={() => {
            void review(r.id, status);
          }}>{status === "reviewed" ? "Mark reviewed" : "Dismiss"}</button>)}
            {r.post_id && <button onClick={() => setRemoving(r.post_id)}>Remove post</button>}
          </div>}</td></tr>)}</tbody></table></div>}
    {removing && <div className="admin-modal-backdrop"><section className="admin-modal" role="dialog" aria-modal="true" aria-label="Confirm post removal">
      <h2>Remove this post?</h2><p>The post will be removed from the community feed.</p>
      <div className="editor-actions"><button className="community-secondary" onClick={() => setRemoving(null)}>Cancel</button>
        <button className="community-primary" onClick={() => void removePost(removing)}>Remove post</button></div>
    </section></div>}
  </section>;
}

export function AdminActivities() {
  const [activities] = useActivities();
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState<"log" | "events">("log");
  if (view === "events") return <><div className="admin-toolbar admin-section">
    <button className="community-secondary" onClick={() => setView("log")}>Activity log</button>
    <button className="community-primary" onClick={() => setView("events")}>Event previews</button>
  </div><AdminEvents /></>;
  return <section className="admin-section"><AdminTitle title="Activity log" subtitle="Workspace history" />
    <div className="admin-toolbar"><button className="community-primary" onClick={() => setView("log")}>Activity log</button>
      <button className="community-secondary" onClick={() => setView("events")}>Event previews</button></div>
    <div className="admin-toolbar"><select aria-label="Filter activity" value={filter} onChange={e => setFilter(e.target.value)}>
      <option value="all">All activity</option>{[...new Set(activities.map(a => a.entity_type))].map(t => <option key={t}>{t}</option>)}</select></div>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Action</th><th>Entity</th><th>Actor</th><th>Date</th></tr></thead>
      <tbody>{activities.filter(a => filter === "all" || a.entity_type === filter).map(a => <tr key={a.id}><td>{a.action}</td><td>{a.entity_type} · {a.entity_id}</td><td>{a.actor}</td><td>{new Date(a.created_at).toLocaleDateString("en-NG")}</td></tr>)}</tbody></table></div>
  </section>;
}

export function AdminSettings() {
  const [profiles] = useAdminProfiles();
  const [assignments, setAssignments] = useAdminAssignments();
  const [user, setUser] = useState(profiles[0]?.id ?? "");
  const [role, setRole] = useState<AdminRole>("platform_admin");
  const [, setActivities] = useActivities();
  return <section className="admin-section"><AdminTitle title="Workspace settings" subtitle="Administration" />
    <form className="admin-panel content-editor" onSubmit={e => {
      e.preventDefault(); if (!user || assignments.some(a => a.user_id === user && a.role === role)) return;
      setAssignments(old => [...old, { user_id: user, role }]); addActivity(setActivities, "Role assigned", "user_role", user);
    }}><h2>Staff roles</h2><p>Role assignments in this preview are stored on this device.</p>
      <div className="editor-grid"><label className="editor-field"><span>User</span><select value={user} onChange={e => setUser(e.target.value)}>{profiles.map(p => <option key={p.id} value={p.id}>{p.display_name}</option>)}</select></label>
        <label className="editor-field"><span>Role</span><select value={role} onChange={e => setRole(e.target.value as AdminRole)}>{adminRoles.map(r => <option key={r}>{r}</option>)}</select></label></div>
      <button className="community-primary">Add role</button>
    </form>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>User</th><th>Role</th><th>Action</th></tr></thead><tbody>
      {assignments.map(a => <tr key={a.user_id + a.role}><td>{profiles.find(p => p.id === a.user_id)?.display_name ?? a.user_id}</td><td>{a.role}</td>
        <td><button className="table-button" onClick={() => setAssignments(old => old.filter(x => x.user_id !== a.user_id || x.role !== a.role))}>Remove</button></td></tr>)}
    </tbody></table></div>
  </section>;
}

export function AdminApplyClicks() {
  const [clicks] = useLocalState<{ opportunity_title: string; opportunity_slug: string; clicked_at: string }[]>("futolife:preview:apply-clicks", []);
  return <section className="admin-section"><AdminTitle title="Apply clicks" subtitle="Opportunity activity" />
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Opportunity</th><th>Slug</th><th>Clicked</th></tr></thead>
      <tbody>{clicks.map((c, i) => <tr key={i}><td>{c.opportunity_title}</td><td>{c.opportunity_slug}</td><td>{new Date(c.clicked_at).toLocaleString("en-NG")}</td></tr>)}</tbody></table>
      {!clicks.length && <p className="admin-empty">No application visits recorded in this preview.</p>}</div>
  </section>;
}
