"use client";


import { LoadingState } from "@/components/loading-state";
import { useEffect, useState, type FormEvent } from "react";
import { makeSlug, type Category } from "@/features/editorial/content-data";
import { createClient } from "@/lib/supabase/client";

export function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function load() {
    const { data, error: loadError } = await createClient().from("opportunity_categories").select("id,name,slug,description").order("name");
    if (loadError) setError(loadError.message); else setCategories((data ?? []) as Category[]);
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true); setError("");
    const exists = categories.some(category => category.id === editing.id);
    const result = exists
      ? await createClient().from("opportunity_categories").update({ name: editing.name.trim(), slug: editing.slug, description: editing.description.trim() }).eq("id", editing.id)
      : await createClient().from("opportunity_categories").insert({ name: editing.name.trim(), slug: editing.slug, description: editing.description.trim() }).select("id,name,slug,description").single();
    if (result.error) setError(result.error.message);
    else { setEditing(null); await load(); }
    setSaving(false);
  }
  return <>
    <div className="admin-toolbar"><button className="community-primary" onClick={() => setEditing({ id: "", name: "", slug: "", description: "" })}>＋ New category</button></div>
    {error && <p role="alert">{error}</p>}
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Name</th><th>Slug</th><th>Description</th><th>Action</th></tr></thead>
      <tbody>{categories.map(category => <tr key={category.id}><td>{category.name}</td><td>{category.slug}</td><td>{category.description}</td>
        <td><button className="table-button" onClick={() => setEditing(category)}>Edit</button></td></tr>)}</tbody></table>
      {loading && <LoadingState label="Loading categories" />}
      {!loading && !categories.length && <p className="admin-empty">No opportunity categories yet.</p>}
    </div>
    {editing && <div className="admin-modal-backdrop"><section className="admin-modal" role="dialog" aria-modal="true" aria-label="Category editor">
      <h2>Category details</h2><form className="content-editor" onSubmit={save}>
        {(["name", "slug", "description"] as const).map(key => <label className="editor-field" key={key}><span>{key}</span>
          <input required={key !== "description"} value={editing[key]} onChange={event => setEditing({ ...editing, [key]: key === "slug" ? makeSlug(event.target.value) : event.target.value })} /></label>)}
        {error && <p role="alert">{error}</p>}
        <div className="editor-actions"><button type="button" className="community-secondary" onClick={() => setEditing(null)}>Cancel</button><button className="community-primary" disabled={saving}>{saving ? "Saving…" : "Save category"}</button></div>
      </form></section></div>}
  </>;
}
