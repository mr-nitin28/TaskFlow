import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoaderProps {
  size?: number;
  className?: string;
  color?: string;
}

/** Full-page centered spinner */
export default function Loader({ size = 36, className, color }: LoaderProps) {
  return (
    <div className={cn("flex items-center justify-center py-20", className)}>
      <Loader2
        size={size}
        className="animate-spin"
        style={{ color: color || "var(--color-brand-secondary)" }}
      />
    </div>
  );
}
