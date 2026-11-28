import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "soft" | "dark";
type Size = "sm" | "md" | "lg" | "icon";

const BASE =
  "inline-flex select-none items-center justify-center gap-2 rounded-md font-semibold tracking-[-0.01em] transition duration-150 disabled:pointer-events-none disabled:translate-x-0 disabled:translate-y-0 disabled:opacity-45 disabled:shadow-none";

const VARIANTS: Record<Variant, string> = {
  primary:
    "border-2 border-ink bg-brand text-ink shadow-[3px_3px_0_#111111] hover:bg-brand-dark hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#111111] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
  secondary:
    "border-2 border-ink bg-white text-ink hover:bg-surface-muted active:translate-y-px",
  ghost: "border-2 border-transparent text-ink-soft hover:border-ink/15 hover:bg-brand-soft/60 hover:text-ink",
  danger:
    "border-2 border-ink bg-coral text-ink shadow-[3px_3px_0_#111111] hover:bg-[#ff5252] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
  soft: "border border-ink/20 bg-brand-soft text-ink hover:border-ink/60",
  dark: "border-2 border-ink bg-ink text-[#FFF8E8] hover:bg-[#2b2b2b]",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3 text-xs",
  md: "h-10 px-4 text-[13px]",
  lg: "h-11 px-5 text-sm",
  icon: "size-10",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonStyles({ variant, size, className })} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonStyles({ variant, size, className })} {...props} />;
}
