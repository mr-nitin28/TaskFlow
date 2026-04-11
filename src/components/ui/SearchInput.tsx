"use client";

import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export default function SearchInput({ value, onChange, placeholder = "Search...", className }: SearchInputProps) {
  return (
    <div className={cn("relative", className)}>
      <Search
        size={16}
        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          "w-full rounded-xl border border-border-default bg-surface py-2.5 pl-10 pr-3.5",
          "text-sm font-medium text-text-primary placeholder:text-text-muted",
          "shadow-[0_2px_10px_rgba(0,0,0,0.04)] outline-none",
          "transition-colors duration-200",
          "focus:border-secondary-500 focus:ring-2 focus:ring-secondary-500/10"
        )}
      />
    </div>
  );
}
