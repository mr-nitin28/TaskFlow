"use client";

import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

// Button variant styles using the TaskFlow design tokens
const variants = {
  primary:
    "bg-brand-primary text-white shadow-md hover:bg-primary-900 active:translate-y-px",
  secondary:
    "border border-border-default bg-surface text-text-primary hover:bg-surface-raised active:translate-y-px",
  inverted:
    "bg-brand-secondary text-white shadow-md hover:bg-secondary-600 active:translate-y-px",
  outlined:
    "border-2 border-brand-primary text-brand-primary bg-transparent hover:bg-primary-50 active:translate-y-px",
  destructive:
    "bg-danger-50 text-brand-danger border border-danger-200 hover:bg-danger-100 active:translate-y-px",
  ghost:
    "text-text-secondary hover:bg-surface-raised hover:text-text-primary active:translate-y-px",
} as const;

const sizes = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-lg",
  md: "h-9 px-4 text-sm gap-2 rounded-xl",
  lg: "h-11 px-6 text-base gap-2 rounded-xl",
  full: "h-11 w-full px-6 text-sm gap-2 rounded-xl justify-center",
} as const;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
  icon?: React.ReactNode;
}

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex shrink-0 items-center font-semibold transition-all duration-150 outline-none select-none",
        "focus-visible:ring-2 focus-visible:ring-secondary-500/40 focus-visible:ring-offset-1",
        "disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 className="size-4 animate-spin" />
      ) : icon ? (
        <span className="shrink-0">{icon}</span>
      ) : null}
      {children}
    </button>
  );
}
