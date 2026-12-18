"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export function AdminSignOut() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    setBusy(true);
    setError("");
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      setBusy(false);
      return;
    }
    window.location.assign("/");
  }

  return (
    <div>
      <button type="button" onClick={signOut} disabled={busy}>
        {busy ? "Signing out…" : "Sign out"}
      </button>
      {error && (
        <p className="admin-signout-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
