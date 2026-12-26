"use client";

import { useState } from "react";
import { FiUser } from "react-icons/fi";

export function ProfileAvatar({ url, name, size = 42 }: { url?: string | null; name?: string; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  return <span className="profile-avatar" style={{ width: size, height: size }} aria-label={name || "Member"}>
    {url && failed !== url ? <img src={url} alt="" onError={() => setFailed(url)} /> : <FiUser aria-hidden="true" />}
  </span>;
}
