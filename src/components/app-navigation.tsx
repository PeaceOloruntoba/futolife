"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiCompass, FiMap, FiBookOpen, FiMessageSquare, FiUser } from "react-icons/fi";

const items = [
  { href: "/explore", label: "Explore", Icon: FiCompass },
  { href: "/map", label: "Map", Icon: FiMap },
  { href: "/hub", label: "Hub", Icon: FiBookOpen },
  { href: "/chats", label: "Chats", Icon: FiMessageSquare },
  { href: "/me", label: "Me", Icon: FiUser },
];

export function AppNavigation() {
  const pathname = usePathname();
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {items.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link href={href} key={href} aria-current={active ? "page" : undefined}>
            <Icon aria-hidden="true" /><span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
