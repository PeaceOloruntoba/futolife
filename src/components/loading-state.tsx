"use client";

import { useEffect, useRef } from "react";

export function LoadingState({ label = "Please wait", overlay = true }: { label?: string; overlay?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element || !overlay) return;
    if (!element.open) element.showModal();
    return () => { if (element.open) element.close(); };
  }, [overlay]);
  const indicator = <div className="loading-indicator" role="status" aria-live="polite">
    <span className="loading-orbit" aria-hidden="true"><img src="/images/logo.webp" alt="" /></span>
    <span>Please wait</span><span className="loading-accessible">{label}</span>
  </div>;
  return overlay ? <dialog ref={dialog} className="loading-dialog" aria-label={label} onCancel={event => event.preventDefault()}>{indicator}</dialog>
    : <div className="loading-inline">{indicator}</div>;
}

export function ButtonSpinner() {
  return <span className="button-spinner" role="status" aria-label="Please wait" />;
}
