"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CampusBrand } from "@/features/community/ui";
import { useLocalState } from "@/features/community/local-state";
import { formatDeadline } from "./content-data";
import { useArticles, useCategories, useOpportunities } from "./content-store";
import { ContentEditor } from "./content-editor";
import { createClient } from "@/lib/supabase/client";
import { AuthPrompt } from "@/components/auth/auth-prompt";

function EditorialHeader() {
  return <><CampusBrand /><nav className="editorial-nav" aria-label="Resources">
    <Link href="/">Home</Link><Link href="/opportunities">Opportunities</Link><Link href="/articles">Articles</Link>
  </nav></>;
}

export function OpportunityDirectory() {
  const [items] = useOpportunities();
  const [categories] = useCategories();
  const categoryName = (id: string | null) => categories.find(c => c.id === id)?.name ?? "Other";
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const visible = items.filter(item => item.status === "published" && (category === "all" || item.category_id === category) &&
    `${item.title} ${item.organization} ${item.location}`.toLowerCase().includes(query.toLowerCase().trim()));
  return <main className="community-page editorial-shell"><EditorialHeader />
    <header className="editorial-hero"><p className="community-kicker">FUTO Life / Opportunities</p>
      <h1>Find your next opportunity.</h1><p>Explore scholarships, internships, jobs and grants for your next step.</p>
      <Link className="community-primary" href="/opportunities/submit">＋ Submit a listing</Link>
    </header>
    <section className="editorial-filter">
      <input aria-label="Search opportunities" placeholder="Search titles, organizations or locations" value={query} onChange={e => setQuery(e.target.value)} />
      <div className="community-choices">{[{ id: "all", name: "All" }, ...categories].map(c =>
        <button key={c.id} aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>{c.name}</button>)}</div>
    </section>
    <div className="editorial-cards">{visible.map(item => <article className="community-card listing-card" key={item.id}>
      <p className="community-kicker">{categoryName(item.category_id)} {item.featured && " / Featured"}</p>
      <h2>{item.title}</h2><p>{item.summary}</p>
      <div className="listing-meta"><span>{item.organization}</span><span>{item.location}</span><span>Deadline · {formatDeadline(item.deadline)}</span></div>
      <Link className="community-primary" href={`/opportunities/${item.slug}`}>View opportunity →</Link>
    </article>)}</div>
    {!visible.length && <p className="community-card">No opportunities match your search.</p>}
  </main>;
}

type ApplyClick = { opportunity_id: string; opportunity_title: string; opportunity_slug: string; clicked_at: string };
export function OpportunityDetail({ slug }: { slug: string }) {
  const [items] = useOpportunities();
  const [categories] = useCategories();
  const [, setClicks] = useLocalState<ApplyClick[]>("futolife:preview:apply-clicks", []);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  useEffect(() => {
    let active = true;
    try {
      void createClient().auth.getUser().then(({ data }) => { if (active) setSignedIn(Boolean(data.user)); });
    } catch { setSignedIn(false); }
    return () => { active = false; };
  }, []);
  const item = items.find(i => i.slug === slug && i.status === "published");
  return <main className="community-page editorial-shell"><EditorialHeader />
    <Link className="editorial-back" href="/opportunities">← All opportunities</Link>
    {item ? <article className="community-card editorial-detail">
      <p className="community-kicker">{categories.find(c => c.id === item.category_id)?.name ?? "Other"} / {item.organization}</p>
      <h1>{item.title}</h1><p>{item.summary}</p>
      <div className="listing-meta"><span>{item.location}</span><span>Deadline · {formatDeadline(item.deadline)}</span></div>
      {([["About", item.description], ["Eligibility", item.eligibility], ["Benefits", item.benefits],
        ["Required documents", item.required_documents], ["Application instructions", item.application_instructions]]).map(([title, body]) =>
          body && <section key={title}><h2>{title}</h2><p>{body}</p></section>)}
      <div className="editor-actions">
        <a className="community-primary" href={signedIn ? item.application_url : `/auth/login?next=${encodeURIComponent(`/opportunities/${slug}`)}`} target={signedIn ? "_blank" : undefined} rel={signedIn ? "noreferrer" : undefined}
          aria-disabled={!signedIn} onClick={async (event) => {
            if (signedIn !== true) { event.preventDefault(); setShowAuthPrompt(true); return; }
            setClicks(old => [{ opportunity_id: item.id, opportunity_title: item.title, opportunity_slug: item.slug, clicked_at: new Date().toISOString() }, ...old]);
            void fetch("/api/opportunities/apply-click", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: item.slug }) });
          }}>{signedIn === null ? "Checking access…" : signedIn ? "Visit application ↗" : "Sign in to apply →"}</a>
        <a className="community-secondary" href={item.source_url} target="_blank" rel="noreferrer">View source ↗</a>
      </div>
      <p className="settings-hint">Applications take place on the provider’s website.</p>
    </article> : <p className="community-card">This opportunity is unavailable.</p>}
    {showAuthPrompt && <AuthPrompt next={`/opportunities/${slug}`} onClose={() => setShowAuthPrompt(false)} />}
  </main>;
}

export function ArticleDirectory() {
  const [articles] = useArticles();
  return <main className="community-page editorial-shell"><EditorialHeader />
    <header className="editorial-hero"><p className="community-kicker">FUTO Life / Editorial</p><h1>Articles & guides</h1>
      <p>Campus stories and practical guides for your next step.</p>
      <Link className="community-primary" href="/opportunities/submit?kind=article">＋ Submit an article</Link>
    </header>
    <div className="editorial-cards">{articles.filter(a => a.status === "published").map(article => <article className="community-card listing-card" key={article.id}>
      <p className="community-kicker">{article.section} {article.featured && " / Featured"}</p>
      <h2>{article.title}</h2><p>{article.excerpt}</p><p className="settings-hint">{article.author_name}</p>
      <Link className="community-primary" href={`/articles/${article.slug}`}>Read article →</Link>
    </article>)}</div>
  </main>;
}

export function ArticleDetail({ slug }: { slug: string }) {
  const [articles] = useArticles();
  const article = articles.find(a => a.slug === slug && a.status === "published");
  return <main className="community-page editorial-shell"><EditorialHeader />
    <Link className="editorial-back" href="/articles">← All articles</Link>
    {article ? <article className="community-card editorial-detail">
      <p className="community-kicker">{article.section} / {article.author_name}</p><h1>{article.title}</h1>
      <p className="article-excerpt">{article.excerpt}</p>
      {article.content.split("\n").filter(Boolean).map((paragraph, i) => <p key={i}>{paragraph}</p>)}
    </article> : <p className="community-card">This article is unavailable.</p>}
  </main>;
}

export function SubmissionPage({ kind }: { kind: "opportunity" | "article" }) {
  const [opportunities, setOpportunities] = useOpportunities();
  const [articles, setArticles] = useArticles();
  const [submitted, setSubmitted] = useState(false);
  return <main className="community-page editorial-shell"><EditorialHeader />
    <header className="editorial-hero"><p className="community-kicker">Editorial submissions</p>
      <h1>Submit an {kind}</h1><p>Prepare a submission for editorial review.</p>
    </header>
    <section className="community-card editorial-detail">
      {submitted ? <><h2>Submission prepared</h2><p>Your preview is saved locally with pending review status.</p><Link className="community-primary" href={kind === "article" ? "/articles" : "/opportunities"}>Back to directory</Link></> :
        <ContentEditor kind={kind} submission onSave={item => {
          if ("organization" in item) setOpportunities([item, ...opportunities]);
          else setArticles([item, ...articles]);
          setSubmitted(true);
        }} />}
    </section>
  </main>;
}
