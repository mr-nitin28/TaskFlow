import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  className?: string;
  children?: React.ReactNode;
}

export default function EmptyState({ icon, title, subtitle, className, children }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-border-default",
        "bg-surface py-14 px-6 text-center",
        className
      )}
    >
      <div className="mb-3 flex size-14 items-center justify-center rounded-2xl border border-border-default bg-surface-raised">
        {icon}
      </div>
      <p className="text-sm font-semibold text-text-primary">{title}</p>
      {subtitle && <p className="mt-1 text-xs text-text-muted">{subtitle}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
