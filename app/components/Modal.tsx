"use client";

import { useEffect } from "react";

/** A centered dialog on desktop, a full-height sheet from the bottom on phones. Esc or the backdrop closes it. */
export default function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 sm:items-start sm:pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-modal
        aria-label={title}
        className={`thin-scroll safe-bottom max-h-[92dvh] w-full overflow-y-auto rounded-t-xl border border-line bg-surface p-4 shadow-2xl sm:max-h-[76vh] sm:rounded-xl sm:p-5 ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}
      >
        {title && (
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-medium text-prose">{title}</h2>
            <button onClick={onClose} className="px-1 text-lg leading-none text-faint hover:text-prose" aria-label="Close">
              ×
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
