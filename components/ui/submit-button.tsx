"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import type { ButtonProps } from "@/components/ui/button-props";

export function SubmitButton({
  children,
  pendingText = "กำลังบันทึก…",
  variant = "primary",
  size = "md",
  className,
  ...props
}: Omit<React.ComponentProps<"button">, "children"> & {
  children: React.ReactNode;
  pendingText?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonStyles({ variant, size, className })}
      {...props}
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : null}
      {pending ? pendingText : children}
    </button>
  );
}
