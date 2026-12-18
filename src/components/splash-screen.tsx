"use client";

import { useEffect, useState } from "react";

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
    <div className="splash" role="status" aria-label="Loading FUTO Life">
      <div className="splash-content animate-pulse">
        <span className="brand-mark">F</span>
        <p>FUTO LIFE</p>
        <span className="spinner" aria-hidden="true" />
      </div>
    </div>
  );
}
