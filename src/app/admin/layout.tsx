import type { ReactNode } from "react";
import Link from "next/link";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="site-header">
        <Link className="brand" href="/">
          FUTO LIFE <span>ADMIN</span>
        </Link>
        <nav>
          <Link href="/admin/dashboard">Dashboard</Link>
          <Link href="/admin/users">Users</Link>
          <Link href="/admin/opportunities">Opportunities</Link>
        </nav>
      </header>
      {children}
    </>
  );
}
