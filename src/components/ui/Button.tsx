"use client";

import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

// Button variant styles using the Royal Midnight Plum & Warm Cream tokens
const variants = {
  primary:
    "bg-[#5D1C6A] text-white shadow-md shadow-[#5D1C6A]/20 hover:bg-[#461451] active:translate-y-px cursor-pointer font-bold",
  secondary:
    "bg-[#CA5995] text-white shadow-md shadow-[#CA5995]/20 hover:bg-[#B23B7C] active:translate-y-px cursor-pointer font-bold",
  inverted:
    "bg-[#FFF1D3] text-[#5D1C6A] border border-[#FFE4A8] hover:bg-[#FFE8B8] active:translate-y-px cursor-pointer font-bold",
  outlined:
    "border-2 border-[#5D1C6A] text-[#5D1C6A] bg-transparent hover:bg-[#F9F0FB] active:translate-y-px cursor-pointer font-bold",
  destructive:
    "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 active:translate-y-px cursor-pointer font-bold",
  ghost:
    "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 active:translate-y-px cursor-pointer font-semibold",
} as const;

const sizes = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-xl",
  md: "h-9.5 px-4 text-xs gap-2 rounded-xl",
  lg: "h-11 px-6 text-sm gap-2 rounded-2xl",
  full: "h-11 w-full px-6 text-sm gap-2 rounded-2xl justify-center",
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
        "inline-flex shrink-0 items-center font-bold transition-all duration-150 outline-none select-none",
        "focus-visible:ring-2 focus-visible:ring-[#5D1C6A]/30 focus-visible:ring-offset-1",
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
      ) : (
        icon && <span className="shrink-0">{icon}</span>
      )}
      {children}
    </button>
  );
}
