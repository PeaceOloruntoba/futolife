"use client";

import { useEffect } from "react";
import { BrandSplash } from "@/components/brand-splash";

const SPLASH_KEY = "futolife:splash-seen";

export function SplashScreen() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.hasAttribute("data-show-splash")) return;
    const timeout = window.setTimeout(() => {
      try { sessionStorage.setItem(SPLASH_KEY, "true"); } catch { /* Storage may be unavailable. */ }
      root.removeAttribute("data-show-splash");
    }, 4000);
    return () => window.clearTimeout(timeout);
  }, []);

  return <div className="first-visit-splash"><BrandSplash /></div>;
}
