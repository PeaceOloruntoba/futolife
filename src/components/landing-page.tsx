import Link from "next/link";

export function LandingPage() {
  return (
    <main className="landing-page">
      <picture className="landing-art">
        <source media="(max-width: 640px)" srcSet="/images/title-mobile.webp" />
        <img src="/images/title-desktop.webp" alt="FUTO campus at sunset" fetchPriority="high" />
      </picture>
      <nav className="landing-actions" aria-label="Get started">
        <Link className="landing-hit landing-enter" href="/explore" aria-label="Enter Campus" />
        <Link className="landing-hit landing-signin" href="/auth/login" aria-label="Sign in" />
        <Link className="landing-hit landing-tour" href="/explore" aria-label="Take a tour" />
      </nav>
      <div className="sr-only">
        <h1>Campus is yours.</h1>
        <p>From the Main Gate to night class. Find your people and make FUTO yours.</p>
      </div>
    </main>
  );
}
