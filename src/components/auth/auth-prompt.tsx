import Link from "next/link";

export function AuthPrompt({ onClose, next = "/chats" }: { onClose: () => void; next?: string }) {
  return <div className="auth-prompt-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="auth-prompt" role="dialog" aria-modal="true" aria-labelledby="auth-prompt-title">
      <button className="auth-prompt-close" type="button" aria-label="Close" onClick={onClose}>×</button>
      <p className="community-kicker">Keep exploring with FUTO Life</p>
      <h2 id="auth-prompt-title">Join the campus community</h2>
      <p>Sign in to connect with people, join campus spaces, and keep your experience going across devices.</p>
      <Link className="community-primary" href={`/auth/signup?next=${encodeURIComponent(next)}`}>Create your free account →</Link>
      <Link className="community-secondary" href={`/auth/login?next=${encodeURIComponent(next)}`}>I already have an account</Link>
    </section>
  </div>;
}
