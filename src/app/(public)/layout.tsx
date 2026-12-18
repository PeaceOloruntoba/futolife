import type { ReactNode } from "react";
import Link from "next/link";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <><header className="site-header"><Link className="brand" href="/">FUTO LIFE</Link><nav><Link href="/opportunities">Opportunities</Link><Link href="/articles">Articles</Link></nav></header>{children}<footer className="site-footer"><span>© FUTO Life</span><nav><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav></footer></>;
}
