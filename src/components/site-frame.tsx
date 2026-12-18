import Link from "next/link";
import type { ReactNode } from "react";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="site-logo" href="/" aria-label="FUTO Life home">
        <span className="site-logo-mark" aria-hidden="true">
          F
        </span>
        <span>FUTO LIFE</span>
      </Link>
      <nav aria-label="Main navigation">
        <Link href="/explore">Explore</Link>
        <Link href="/community">Community</Link>
        <Link href="/opportunities">Opportunities</Link>
        <Link href="/articles">Stories</Link>
        <Link className="site-header-cta" href="/explore">
          Explore FUTO <span aria-hidden="true">↗</span>
        </Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>© {new Date().getFullYear()} FUTO Life · Find your place. Find your people.</p>
      <nav aria-label="Legal">
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <a href="mailto:hello@futolife.com">Contact</a>
      </nav>
    </footer>
  );
}

export function SiteFrame({
  children,
  variant = "default",
}: {
  children: ReactNode;
  variant?: "default" | "landing";
}) {
  return (
    <div
      className={`site-frame${variant === "landing" ? " site-frame-landing" : ""}`}
    >
      <SiteHeader />
      <div className="site-content">{children}</div>
      <SiteFooter />
    </div>
  );
}
