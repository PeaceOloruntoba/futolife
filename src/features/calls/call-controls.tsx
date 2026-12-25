"use client";

import type { IconType } from "react-icons";

export function CallIconButton({ icon: Icon, label, onClick, disabled = false, tone = "normal", pressed }: {
  icon: IconType; label: string; onClick: () => void; disabled?: boolean;
  tone?: "normal" | "answer" | "end"; pressed?: boolean;
}) {
  return <button type="button" className={`call-icon-button call-icon-${tone}`} aria-label={label}
    title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
    <Icon aria-hidden="true" />
  </button>;
}
