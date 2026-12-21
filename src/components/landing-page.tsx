import Link from "next/link";
import Image from "next/image";

export function LandingPage() {
  return (
    <>
    <main className="landing-page">
      <Image
        className="landing-background"
        src="/images/landing-background.webp"
        alt=""
        fill
        priority
        sizes="100vw"
      />
      <div className="landing-shade" aria-hidden="true" />
      <Link className="landing-brand" href="/" aria-label="FUTO Life home">
        <Image src="/images/logo.webp" alt="" width={420} height={420} />
      </Link>
      <nav className="landing-resource-nav" aria-label="Information and resources">
        <Link href="/opportunities">Opportunities</Link>
        <Link href="/articles">Articles</Link>
        <Link href="/privacy">Privacy policy</Link>
        <Link href="/terms">Terms &amp; conditions</Link>
      </nav>
      <section className="landing-content">
        <h1>Campus<br />is yours.</h1>
        <p>From the Main Gate to night class.<br />Find your people and make FUTO yours.</p>
        <nav className="landing-actions" aria-label="Get started">
          <Link className="landing-primary" href="/explore">Enter Campus <span aria-hidden="true">→</span></Link>
          <div className="landing-secondary">
            <Link href="/auth/login">Sign in</Link>
            <Link href="/tour">Take a tour <span aria-hidden="true">↗</span></Link>
          </div>
        </nav>
      </section>
    </main>
    <footer className="site-footer"><span>FUTO Life</span><nav aria-label="Resources and legal">
      <Link href="/opportunities">Opportunities</Link><Link href="/articles">Articles</Link>
      <Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link>
    </nav></footer>
    </>
  );
}
