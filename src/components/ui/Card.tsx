import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Add a colored left border accent */
  accent?: string;
  /** Make the card interactive (hover effects) */
  interactive?: boolean;
  /** Selected state */
  selected?: boolean;
}

export default function Card({
  accent,
  interactive = false,
  selected = false,
  className,
  children,
  style,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "bg-surface rounded-2xl border border-border-default",
        "shadow-[0_1px_4px_rgba(0,0,0,0.04),0_4px_14px_rgba(0,0,0,0.03)]",
        interactive && "cursor-pointer transition-all duration-200 hover:shadow-md",
        selected && "border-secondary-400 bg-secondary-50/30",
        className
      )}
      style={{
        borderLeftWidth: accent ? "3.5px" : undefined,
        borderLeftColor: accent,
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}
