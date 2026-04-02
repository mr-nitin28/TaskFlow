"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface GuestBannerProps {
  accentColor?: string;
  className?: string;
}

/** Reusable banner prompting guest users to sign up */
export default function GuestBanner({ accentColor = "#10B981", className }: GuestBannerProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-2xl border border-border-default bg-surface px-5 py-3.5",
        "shadow-[0_1px_4px_rgba(0,0,0,0.04)]",
        className
      )}
      style={{ borderLeftWidth: 4, borderLeftColor: accentColor }}
    >
      <Sparkles size={16} style={{ color: accentColor }} className="shrink-0" />
      <span className="text-sm text-text-secondary">
        Temporary session.{" "}
        <Link
          href="/signup"
          className="font-bold no-underline"
          style={{ color: accentColor }}
        >
          Sign up
        </Link>{" "}
        for cloud sync and permanent storage.
      </span>
    </div>
  );
}
