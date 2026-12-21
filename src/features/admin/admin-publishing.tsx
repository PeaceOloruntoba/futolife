"use client";

import { useState } from "react";
import { ContentEditor } from "@/features/editorial/content-editor";
import { type Article, type Opportunity, type PublishingStatus } from "@/features/editorial/content-data";
import { addActivity, useActivities, useArticles, useCategories, useOpportunities } from "@/features/editorial/content-store";
import { AdminCategories } from "./admin-categories";

export function AdminPublishing() {
  const [opportunities, setOpportunities] = useOpportunities();
  const [articles, setArticles] = useArticles();
  const [activities, setActivities] = useActivities();
  const [categories] = useCategories();
  const [kind, setKind] = useState<"opportunity" | "article" | "category">("opportunity");
  const [editing, setEditing] = useState<{ op?: Opportunity; article?: Article } | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const rows = kind === "opportunity" ? opportunities : articles;
  const visible = rows.filter(row => row.title.toLowerCase().includes(query.toLowerCase()) && (status === "all" || row.status === status));
  function save(item: Opportunity | Article, nextStatus: PublishingStatus) {
    const next = { ...item, status: nextStatus };
    if ("organization" in next) setOpportunities(old => [next, ...old.filter(row => row.id !== next.id)]);
    else setArticles(old => [next, ...old.filter(row => row.id !== next.id)]);
    addActivity(setActivities, "Content saved", "organization" in next ? "opportunity" : "article", next.id);
    setEditing(null);
  }
  function changeStatus(id: string, next: PublishingStatus) {
    if (kind === "opportunity") setOpportunities(old => old.map(row => row.id === id ? { ...row, status: next } : row));
    else setArticles(old => old.map(row => row.id === id ? { ...row, status: next } : row));
    addActivity(setActivities, `Content marked ${next}`, kind, id);
  }
  return <section className="admin-section">
    <div className="admin-heading"><div><p className="community-kicker">Editorial workspace</p><h1>Publishing</h1></div>
      {kind !== "category" && <button className="community-primary" onClick={() => setEditing({})}>＋ New {kind}</button>}</div>
    <div className="admin-toolbar">
      {(["opportunity", "article", "category"] as const).map(k => <button key={k} className="community-secondary" aria-pressed={kind === k} onClick={() => setKind(k)}>{k === "article" ? "Articles" : k === "category" ? "Categories" : "Opportunities"}</button>)}
      {kind !== "category" && <>
      <input aria-label="Search content" placeholder="Search content…" value={query} onChange={e => setQuery(e.target.value)} />
      <select aria-label="Filter status" value={status} onChange={e => setStatus(e.target.value)}><option value="all">All statuses</option>
        {["draft","pending_review","published","rejected","archived"].map(s => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}</select></>}
    </div>
    {kind === "category" ? <AdminCategories /> : <>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Title</th><th>Section</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{visible.map(row => <tr key={row.id}><td><strong>{row.title}</strong><small>{row.slug}</small></td>
        <td>{"organization" in row ? categories.find(c => c.id === row.category_id)?.name ?? "Other" : row.section}</td><td><span className="status-pill">{row.status.replaceAll("_"," ")}</span></td>
        <td><div className="table-actions"><button onClick={() => setEditing("organization" in row ? { op: row } : { article: row })}>Edit</button>
          {row.status === "pending_review" && <>
            {activities.find(a => a.entity_id === row.id)?.action === "Content reviewed" ?
              <button onClick={() => changeStatus(row.id, "published")}>Publish</button> :
              <button onClick={() => addActivity(setActivities, "Content reviewed", kind, row.id)}>Mark reviewed</button>}
            <button onClick={() => changeStatus(row.id, "rejected")}>Reject</button>
          </>}
          {row.status !== "archived" && <button onClick={() => changeStatus(row.id, "archived")}>Archive</button>}</div></td></tr>)}</tbody></table>
      {!visible.length && <p className="admin-empty">No matching content.</p>}
    </div></>}
    {editing && <div className="admin-modal-backdrop"><section className="admin-modal" role="dialog" aria-modal="true" aria-label={`Edit ${kind}`}>
      <h2>{editing.op || editing.article ? "Edit" : "New"} {kind}</h2>
      <ContentEditor key={editing.op?.id ?? editing.article?.id ?? "new"} kind={kind === "article" ? "article" : "opportunity"} opportunity={editing.op} article={editing.article}
        onSave={save} onCancel={() => setEditing(null)} />
    </section></div>}
  </section>;
}
