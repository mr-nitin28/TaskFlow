import { cn } from "@/lib/utils";

interface PageHeaderProps {
  icon: React.ReactNode;
  iconGradient: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}

/** Standard page header: icon badge + title + optional action */
export default function PageHeader({
  icon,
  iconGradient,
  title,
  subtitle,
  action,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 mb-6 md:flex-row md:items-start md:justify-between md:mb-8",
        className
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3 mb-1.5">
          <div
            className="flex size-9 md:size-[42px] shrink-0 items-center justify-center rounded-xl shadow-lg"
            style={{ background: iconGradient }}
          >
            {icon}
          </div>
          <h1 className="text-2xl md:text-[30px] font-black text-text-primary tracking-tight leading-none">
            {title}
          </h1>
        </div>
        {subtitle && (
          <p className="text-xs md:text-sm text-text-muted pl-12 md:pl-[54px]">{subtitle}</p>
        )}
      </div>
      {action && <div className="w-full md:w-auto">{action}</div>}
    </div>
  );
}
