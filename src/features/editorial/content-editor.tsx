"use client";

import { useState, type FormEvent } from "react";
import { makeSlug, type Article, type Opportunity, type PublishingStatus } from "./content-data";
import { useCategories } from "./content-store";

type Props = {
  kind: "opportunity" | "article";
  opportunity?: Opportunity;
  article?: Article;
  submission?: boolean;
  onSave: (item: Opportunity | Article, status: PublishingStatus) => void | Promise<void>;
  onCancel?: () => void;
};

const blankOpportunity: Opportunity = {
  id: "", title: "", slug: "", organization: "", category_id: null, summary: "", description: "",
  eligibility: "", benefits: "", required_documents: "", location: "Online", deadline: null,
  application_instructions: "", source_url: "", application_url: "", status: "draft", featured: false,
};
const blankArticle: Article = {
  id: "", title: "", slug: "", excerpt: "", content: "", section: "Guides", cover_image_url: null,
  status: "draft", featured: false, author_name: "FUTO Life Editorial Team",
};

export function ContentEditor({ kind, opportunity, article, submission = false, onSave, onCancel }: Props) {
  const { rows: categories } = useCategories();
  const [op, setOp] = useState<Opportunity>(opportunity ?? blankOpportunity);
  const [art, setArt] = useState<Article>(article ?? blankArticle);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const updateOp = <K extends keyof Opportunity>(key: K, value: Opportunity[K]) => setOp(old => ({ ...old, [key]: value }));
  const updateArt = <K extends keyof Article>(key: K, value: Article[K]) => setArt(old => ({ ...old, [key]: value }));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const intent: PublishingStatus = submission || submitter?.value === "pending_review" ? "pending_review" : "draft";
    const title = kind === "opportunity" ? op.title : art.title;
    const slug = (kind === "opportunity" ? op.slug : art.slug) || makeSlug(title);
    if (!slug) { setError("Enter a title that can be used for the page address."); return; }
    setError(""); setSaving(true);
    const item = kind === "opportunity" ? { ...op, id: op.id || crypto.randomUUID(), slug, status: intent } :
      { ...art, id: art.id || crypto.randomUUID(), slug, status: intent };
    try { await onSave(item, intent); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this content."); }
    finally { setSaving(false); }
  }
  const field = (label: string, value: string, change: (v: string) => void, options?: { required?: boolean; type?: string; multiline?: boolean }) =>
    <label className="editor-field"><span>{label}</span>{options?.multiline ?
      <textarea required={options.required} value={value} onChange={e => change(e.target.value)} rows={3} /> :
      <input required={options?.required} type={options?.type ?? "text"} value={value} onChange={e => change(e.target.value)} />}</label>;
  return <form className="content-editor" onSubmit={submit}>
    {kind === "opportunity" ? <>
      <div className="editor-grid">
        {field("Title", op.title, v => updateOp("title", v), { required: true })}
        {field("Organization", op.organization, v => updateOp("organization", v), { required: true })}
        <label className="editor-field"><span>Category</span><select value={op.category_id ?? ""} onChange={e => updateOp("category_id", e.target.value || null)}><option value="">Select category</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        {field("Location", op.location, v => updateOp("location", v), { required: true })}
        {field("Deadline", op.deadline?.slice(0, 10) ?? "", v => updateOp("deadline", v ? v + "T23:59:00+01:00" : null), { type: "date" })}
        {field("Page slug (optional)", op.slug, v => updateOp("slug", makeSlug(v)))}
      </div>
      {field("Summary", op.summary, v => updateOp("summary", v), { multiline: true, required: true })}
      {(["description", "eligibility", "benefits", "required_documents", "application_instructions"] as const).map(key =>
        <div key={key}>{field(key.replaceAll("_", " "), op[key], v => updateOp(key, v), { multiline: true })}</div>)}
      <div className="editor-grid">
        {field("Source URL", op.source_url, v => updateOp("source_url", v), { type: "url", required: true })}
        {field("Application URL", op.application_url, v => updateOp("application_url", v), { type: "url", required: true })}
      </div>
    </> : <>
      <div className="editor-grid">
        {field("Title", art.title, v => updateArt("title", v), { required: true })}
        {field("Section", art.section, v => updateArt("section", v), { required: true })}
        {field("Author name", art.author_name, v => updateArt("author_name", v), { required: true })}
        {field("Page slug (optional)", art.slug, v => updateArt("slug", makeSlug(v)))}
      </div>
      {field("Excerpt", art.excerpt, v => updateArt("excerpt", v), { multiline: true, required: true })}
      {field("Content", art.content, v => updateArt("content", v), { multiline: true, required: true })}
      {field("Cover image URL (optional)", art.cover_image_url ?? "", v => updateArt("cover_image_url", v || null), { type: "url" })}
    </>}
    {!submission && <label className="editor-check"><input type="checkbox" checked={kind === "opportunity" ? op.featured : art.featured} onChange={e => kind === "opportunity" ? updateOp("featured", e.target.checked) : updateArt("featured", e.target.checked)} /> Featured</label>}
    {error && <p role="alert">{error}</p>}
    <div className="editor-actions">
      {onCancel && <button type="button" className="community-secondary" onClick={onCancel}>Cancel</button>}
      {!submission && <button className="community-secondary" type="submit" value="draft" disabled={saving}>{saving ? "Saving…" : "Save draft"}</button>}
      <button className="community-primary" type="submit" value="pending_review" disabled={saving}>{saving ? "Saving…" : "Submit for review →"}</button>
    </div>
  </form>;
}
