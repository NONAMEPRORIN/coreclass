"use client";

import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Mount detection without a render-phase state update. */
const subscribeToNothing = () => () => {};

const SIZES = {
  sm: "sm:max-w-md",
  md: "sm:max-w-xl",
  lg: "sm:max-w-3xl",
} as const;

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  // Portals need the DOM, so render nothing until the browser takes over.
  const mounted = useSyncExternalStore(subscribeToNothing, () => true, () => false);

  // Escape to close, focus handling and background scroll lock while open.
  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKey);
    const body = document.body;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;

    // Move focus into the dialog so keyboard and assistive tech start there.
    const focusTimer = window.setTimeout(() => dialogRef.current?.focus(), 0);

    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  return createPortal(
    // Rendered into document.body so page-level animations/transforms (which
    // create a containing block for position:fixed) can never displace the dialog.
    <div className="fixed inset-0 z-[80] flex h-[100dvh] w-full items-center justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6">
      <button
        type="button"
        aria-label="ปิดหน้าต่าง"
        onClick={onClose}
        className="absolute inset-0 animate-fade-in bg-ink/60"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          "relative z-10 flex max-h-full w-full flex-col overflow-hidden rounded-lg border-[3px] border-ink bg-surface outline-none animate-scale-in sm:max-h-[88dvh]",
          "shadow-[4px_4px_0_#111111] sm:shadow-[8px_8px_0_#111111]",
          SIZES[size],
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b-2 border-ink bg-surface px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-bold leading-6 tracking-[-0.02em] text-ink sm:text-lg">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-1 text-[12.5px] leading-5 text-muted sm:text-[13px]">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-md border border-ink/20 p-1.5 text-ink-soft transition hover:border-ink hover:bg-brand"
            aria-label="ปิด"
          >
            <X className="size-4" />
          </button>
        </div>
        {/* Long forms scroll inside the dialog; the header stays reachable. */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 [touch-action:pan-y] sm:px-6 sm:py-5">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
