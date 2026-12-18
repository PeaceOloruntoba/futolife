import Link from "next/link";
import { PageShell } from "@/components/page-shell";

export default function HomePage() {
  return (
    <>
      <header className="site-header">
        <Link className="brand" href="/"><span className="brand-mark">F</span>FUTO LIFE</Link>
        <nav aria-label="Main"><Link href="/auth/login">Log in</Link><Link href="/auth/signup">Join</Link></nav>
      </header>
      <PageShell eyebrow="Your campus, connected" title="Find your place. Find your people." description="Explore FUTO, study together, share a little gist, and make campus yours.">
        <Link className="action-link" href="/auth/signup">Get started <span aria-hidden="true">↗</span></Link>
      </PageShell>
      <footer className="site-footer"><span>© {new Date().getFullYear()} FUTO Life</span><nav><Link href="/opportunities">Opportunities</Link><Link href="/articles">Articles</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav></footer>
    </>
  );
}
