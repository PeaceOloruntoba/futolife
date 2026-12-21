"use client";

import { useState, type FormEvent } from "react";
import { makeSlug, type Category } from "@/features/editorial/content-data";
import { useCategories } from "@/features/editorial/content-store";

export function AdminCategories() {
  const [categories, setCategories] = useCategories();
  const [editing, setEditing] = useState<Category | null>(null);
  function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setCategories(old => [editing, ...old.filter(c => c.id !== editing.id)]);
    setEditing(null);
  }
  return <>
    <div className="admin-toolbar"><button className="community-primary" onClick={() => setEditing({ id: crypto.randomUUID(), name: "", slug: "", description: "" })}>＋ New category</button></div>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Name</th><th>Slug</th><th>Description</th><th>Action</th></tr></thead>
      <tbody>{categories.map(c => <tr key={c.id}><td>{c.name}</td><td>{c.slug}</td><td>{c.description}</td>
        <td><button className="table-button" onClick={() => setEditing(c)}>Edit</button></td></tr>)}</tbody></table></div>
    {editing && <div className="admin-modal-backdrop"><section className="admin-modal" role="dialog" aria-modal="true" aria-label="Category editor">
      <h2>Category details</h2><form className="content-editor" onSubmit={save}>
        {(["name","slug","description"] as const).map(key => <label className="editor-field" key={key}><span>{key}</span>
          <input required={key !== "description"} value={editing[key]} onChange={e => setEditing({ ...editing, [key]: key === "slug" ? makeSlug(e.target.value) : e.target.value })} /></label>)}
        <div className="editor-actions"><button type="button" className="community-secondary" onClick={() => setEditing(null)}>Cancel</button><button className="community-primary">Save category</button></div>
      </form></section></div>}
  </>;
}
