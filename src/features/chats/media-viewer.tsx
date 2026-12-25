"use client";

import { useEffect, useRef, useState } from "react";
import { FiMaximize2, FiX } from "react-icons/fi";

export function MediaViewer({ src, kind, label, children }: {
  src: string; kind: "image" | "video"; label: string; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    element.showModal();
    return () => { if (element.open) element.close(); };
  }, [open]);
  return <>
    <button type="button" className="media-expand-trigger" aria-label={`Expand ${label}`} onClick={() => setOpen(true)}>{children}</button>
    {open && <dialog ref={dialog} className="media-viewer" aria-label={label} onClose={() => setOpen(false)}
      onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <button type="button" className="media-viewer-close" aria-label="Close expanded view" onClick={() => setOpen(false)}><FiX /></button>
      {kind === "image" ? <img src={src} alt={label} /> : <video src={src} controls autoPlay playsInline />}
    </dialog>}
  </>;
}
