"use client";


import { LoadingState } from "@/components/loading-state";
import { useCallback, useEffect, useState } from "react";
import { ContentEditor } from "@/features/editorial/content-editor";
import { type Article, type Opportunity, type PublishingStatus } from "@/features/editorial/content-data";
import { addActivity, useActivities } from "@/features/editorial/content-store";
import { createClient } from "@/lib/supabase/client";
import { AdminCategories } from "./admin-categories";

export function AdminPublishing() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [activities, setActivities] = useActivities();
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [kind, setKind] = useState<"opportunity" | "article" | "category">("opportunity");
  const [editing, setEditing] = useState<{ op?: Opportunity; article?: Article } | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const supabase = createClient();
    const [{ data: ops, error: opsError }, { data: arts, error: artsError }, { data: cats, error: catsError }] = await Promise.all([
      supabase.from("opportunities").select("*").order("created_at", { ascending: false }),
      supabase.from("articles").select("*").order("created_at", { ascending: false }),
      supabase.from("opportunity_categories").select("id,name").order("name"),
    ]);
    const issue = opsError ?? artsError ?? catsError;
    if (issue) setError(issue.message);
    else { setOpportunities((ops ?? []) as Opportunity[]); setArticles((arts ?? []) as Article[]); setCategories(cats ?? []); }
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const rows = kind === "opportunity" ? opportunities : articles;
  const visible = rows.filter(row => row.title.toLowerCase().includes(query.toLowerCase()) && (status === "all" || row.status === status));
  async function save(item: Opportunity | Article, nextStatus: PublishingStatus) {
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw authError ?? new Error("Sign in to manage publishing.");
    const isOpportunity = "organization" in item;
    const exists = isOpportunity ? opportunities.some(row => row.id === item.id) : articles.some(row => row.id === item.id);
    const table = isOpportunity ? "opportunities" : "articles";
    const value = { ...item, status: nextStatus, updated_at: new Date().toISOString() };
    if (nextStatus === "published" && !isOpportunity && !(item as Article).published_at) (value as Article).published_at = new Date().toISOString();
    const result = exists
      ? await supabase.from(table).update(value).eq("id", item.id)
      : await supabase.from(table).insert({ ...value, created_by: user.id });
    if (result.error) throw result.error;
    await load(); setEditing(null);
  }
  async function changeStatus(id: string, next: PublishingStatus) {
    const table = kind === "opportunity" ? "opportunities" : "articles";
    const values: Record<string, string | null> = { status: next, updated_at: new Date().toISOString() };
    if (kind === "article" && next === "published") values.published_at = articles.find(article => article.id === id)?.published_at ?? new Date().toISOString();
    const { error: updateError } = await createClient().from(table).update(values).eq("id", id);
    if (updateError) setError(updateError.message);
    else { await load(); addActivity(setActivities, `Content marked ${next}`, kind, id); }
  }

  return <section className="admin-section">
    <div className="admin-heading"><div><p className="community-kicker">Editorial workspace</p><h1>Publishing</h1></div>
      {kind !== "category" && <button className="community-primary" onClick={() => setEditing({})}>＋ New {kind}</button>}</div>
    <div className="admin-toolbar">
      {(["opportunity", "article", "category"] as const).map(value => <button key={value} className="community-secondary" aria-pressed={kind === value} onClick={() => setKind(value)}>{value === "article" ? "Articles" : value === "category" ? "Categories" : "Opportunities"}</button>)}
      {kind !== "category" && <><input aria-label="Search content" placeholder="Search content…" value={query} onChange={event => setQuery(event.target.value)} />
        <select aria-label="Filter status" value={status} onChange={event => setStatus(event.target.value)}><option value="all">All statuses</option>{["draft", "pending_review", "published", "rejected", "archived"].map(value => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></>}
    </div>
    {error && <p role="alert">{error}</p>}
    {kind === "category" ? <AdminCategories /> : <>
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Title</th><th>Section</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{visible.map(row => <tr key={row.id}><td><strong>{row.title}</strong><small>{row.slug}</small></td>
          <td>{"organization" in row ? categories.find(category => category.id === row.category_id)?.name ?? "Other" : row.section}</td><td><span className="status-pill">{row.status.replaceAll("_", " ")}</span></td>
          <td><div className="table-actions"><button onClick={() => setEditing("organization" in row ? { op: row } : { article: row })}>Edit</button>
            {row.status === "pending_review" && <>{activities.find(activity => activity.entity_id === row.id)?.action === "Content reviewed" ? <button onClick={() => void changeStatus(row.id, "published")}>Publish</button> : <button onClick={() => addActivity(setActivities, "Content reviewed", kind, row.id)}>Mark reviewed</button>}<button onClick={() => void changeStatus(row.id, "rejected")}>Reject</button></>}
            {row.status !== "archived" && <button onClick={() => void changeStatus(row.id, "archived")}>Archive</button>}</div></td></tr>)}</tbody></table>
        {loading && <LoadingState label="Loading publishing records" />}{!loading && !visible.length && <p className="admin-empty">No matching content.</p>}
      </div>
    </>}
    {editing && <div className="admin-modal-backdrop"><section className="admin-modal" role="dialog" aria-modal="true" aria-label={`Edit ${kind}`}>
      <h2>{editing.op || editing.article ? "Edit" : "New"} {kind}</h2>
      <ContentEditor key={editing.op?.id ?? editing.article?.id ?? "new"} kind={kind === "article" ? "article" : "opportunity"} opportunity={editing.op} article={editing.article} onSave={save} onCancel={() => setEditing(null)} />
    </section></div>}
  </section>;
}
