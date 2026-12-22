"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FiCompass, FiMap, FiBookOpen, FiMessageSquare, FiUser } from "react-icons/fi";
import { createClient } from "@/lib/supabase/client";
import { AuthPrompt } from "@/components/auth/auth-prompt";

const items = [
  { href: "/explore", label: "Explore", Icon: FiCompass },
  { href: "/map", label: "Map", Icon: FiMap },
  { href: "/hub", label: "Hub", Icon: FiBookOpen },
  { href: "/chats", label: "Chats", Icon: FiMessageSquare },
  { href: "/me", label: "Me", Icon: FiUser },
];

export function AppNavigation() {
  const pathname = usePathname();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [promptNext, setPromptNext] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    try {
      const supabase = createClient();
      void supabase.auth.getUser().then(({ data }) => { if (active) setSignedIn(Boolean(data.user)); });
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { if (active) setSignedIn(Boolean(session?.user)); });
      return () => { active = false; subscription.unsubscribe(); };
    } catch { setSignedIn(false); return () => { active = false; }; }
  }, []);
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {items.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        const gated = ["/hub", "/chats", "/me"].includes(href) && signedIn !== true;
        return (
          <Link href={gated ? pathname : href} key={href} aria-current={active ? "page" : undefined} onClick={gated ? async (event) => {
            event.preventDefault();
            try {
              const { data } = await createClient().auth.getUser();
              if (data.user) { setSignedIn(true); window.location.assign(href); return; }
            } catch { /* The visitor will be offered the public signup flow. */ }
            setPromptNext(href);
          } : undefined}>
            <Icon aria-hidden="true" /><span>{label}</span>
          </Link>
        );
      })}
      {promptNext && <AuthPrompt next={promptNext} onClose={() => setPromptNext(null)} />}
    </nav>
  );
}
