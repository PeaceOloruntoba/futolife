import Link from "next/link";

export function SectionTabs({ items }: { items: { href: string; label: string }[] }) {
  return <nav className="section-tabs" aria-label="Section pages">{items.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}</nav>;
}
