"use client";

import { createContext, use, useCallback, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";

type ToastTone = "success" | "error" | "info";
type ToastItem = { id: number; message: string; tone: ToastTone };

type ToastApi = {
  show: (message: string, tone?: ToastTone) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const TONE_STYLES: Record<ToastTone, { icon: ReactNode; tile: string }> = {
  success: { icon: <CheckCircle2 className="size-4 text-ink" />, tile: "border-ink bg-brand" },
  error: { icon: <TriangleAlert className="size-4 text-coral" />, tile: "border-coral/40 bg-coral-soft" },
  info: { icon: <Info className="size-4 text-accent" />, tile: "border-accent/30 bg-accent-soft" },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    (message: string, tone: ToastTone = "info") => {
      const id = Date.now() + Math.random();
      setToasts((current) => [...current, { id, message, tone }]);
      window.setTimeout(() => remove(id), 4500);
    },
    [remove],
  );

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (message: string) => show(message, "success"),
      error: (message: string) => show(message, "error"),
      info: (message: string) => show(message, "info"),
    }),
    [show],
  );

  return (
    <ToastContext value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:pr-6">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border-2 border-ink bg-white p-3.5 shadow-[4px_4px_0_#111111] animate-scale-in"
            role="status"
          >
            <span className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded border ${TONE_STYLES[toast.tone].tile}`}>
              {TONE_STYLES[toast.tone].icon}
            </span>
            <p className="flex-1 text-[13px] font-medium leading-6 text-ink">{toast.message}</p>
            <button
              type="button"
              onClick={() => remove(toast.id)}
              className="rounded p-1 text-muted transition hover:bg-surface-muted hover:text-ink"
              aria-label="ปิดการแจ้งเตือน"
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}

export function useToast() {
  const context = use(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
