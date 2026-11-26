import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "soft" | "dark";
type Size = "sm" | "md" | "lg" | "icon";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition duration-200 disabled:pointer-events-none disabled:opacity-50 select-none";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-brand text-white shadow-brand hover:bg-brand-dark active:scale-[0.985]",
  secondary:
    "border border-line bg-white text-ink-soft shadow-sm hover:border-brand/30 hover:text-brand",
  ghost: "text-muted hover:bg-canvas hover:text-ink",
  danger: "bg-rose-600 text-white shadow-sm hover:bg-rose-700 active:scale-[0.985]",
  soft: "bg-brand-soft text-brand hover:bg-indigo-100",
  dark: "bg-navy text-white shadow-sm hover:bg-slate-800",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-[15px]",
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
