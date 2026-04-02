import { cn } from "@/lib/utils";

interface BadgeProps {
  label: string;
  color: string;
  bg?: string;
  size?: "sm" | "md";
  className?: string;
}

/** Colored badge for status/priority indicators */
export default function Badge({ label, color, bg, size = "md", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center font-bold whitespace-nowrap shrink-0 rounded-lg",
        size === "sm" ? "px-1.5 py-0.5 text-[9px]" : "px-2.5 py-1 text-[11px]",
        className
      )}
      style={{
        color,
        backgroundColor: bg || `${color}12`,
        border: `1px solid ${color}20`,
      }}
    >
      {label}
    </span>
  );
}
