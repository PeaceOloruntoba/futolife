import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <main className="auth-frame">
      <aside className="auth-scene">
        <Image src="/images/landing-background.webp" alt="" fill sizes="(max-width: 700px) 100vw, 50vw" />
        <div className="auth-scene-shade" />
        <Link className="auth-logo" href="/" aria-label="FUTO Life home">
          <Image src="/images/logo.webp" alt="" width={420} height={420} />
        </Link>
        <div className="auth-location"><strong>FUTO</strong><span>Ihiagwa, Owerri</span></div>
      </aside>
      <div className="auth-stage"><div className="auth-card">{children}</div></div>
    </main>
  );
}
