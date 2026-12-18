"use client";

import { useEffect, useState } from "react";
import { LoadingIndicator } from "@/components/loading-indicator";

const SPLASH_KEY = "futolife:splash-seen";

export function SplashScreen() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SPLASH_KEY)) return;
      sessionStorage.setItem(SPLASH_KEY, "true");
      setVisible(true);
      const timeout = window.setTimeout(() => setVisible(false), 4000);
      return () => window.clearTimeout(timeout);
    } catch {
      return;
    }
  }, []);

  if (!visible) return null;

  return (
    <div className="splash splash-art" role="status" aria-label="FUTO Life is loading">
      <picture>
        <source media="(max-width: 640px)" srcSet="/images/splash-mobile.webp" />
        <img src="/images/splash-desktop.webp" alt="FUTO Life — Explore. Connect. Study. Owerri, Nigeria / Campus Edition" />
      </picture>
    </div>
  );
}
