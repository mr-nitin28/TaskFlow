"use client";

import Link from "next/link";
import { UserPlus, LogIn } from "lucide-react";

interface SidebarGuestCardProps {
  open: boolean;
}

export default function SidebarGuestCard({ open }: SidebarGuestCardProps) {
  if (open) {
    return (
      <div className="rounded-xl p-3.5 bg-gradient-to-br from-secondary-50 to-secondary-50 border border-secondary-200/40">
        <div className="text-[13px] font-bold text-text-primary mb-0.5">Welcome, Guest!</div>
        <div className="text-xs text-text-secondary mb-3.5 leading-relaxed">
          Sign up to save your work permanently
        </div>
        <Link
          href="/signup"
          className="flex items-center justify-center gap-2 rounded-lg py-2.5 text-[13px] font-bold text-white no-underline mb-2 shadow-md"
          style={{ background: "linear-gradient(135deg, #10B981, #059669)" }}
        >
          <UserPlus size={14} /> Sign Up Free
        </Link>
        <Link
          href="/login"
          className="flex items-center justify-center gap-2 rounded-lg py-2 text-[13px] font-semibold text-text-secondary no-underline border border-border-default bg-surface"
        >
          <LogIn size={14} /> Log In
        </Link>
      </div>
    );
  }

  // Collapsed state — icon buttons
  return (
    <div className="flex flex-col items-center gap-2">
      <Link
        href="/signup"
        title="Sign Up"
        className="flex size-10 items-center justify-center rounded-xl text-white no-underline shadow-md"
        style={{ background: "linear-gradient(135deg, #10B981, #059669)" }}
      >
        <UserPlus size={17} />
      </Link>
      <Link
        href="/login"
        title="Log In"
        className="flex size-10 items-center justify-center rounded-xl text-text-muted no-underline border border-border-default bg-surface-raised"
      >
        <LogIn size={17} />
      </Link>
    </div>
  );
}
