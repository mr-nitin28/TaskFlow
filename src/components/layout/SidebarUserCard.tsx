"use client";

import { User } from "@supabase/supabase-js";

interface SidebarUserCardProps {
  user: User;
  open: boolean;
}

export default function SidebarUserCard({ user, open }: SidebarUserCardProps) {
  const initial =
    user.user_metadata?.display_name?.charAt(0).toUpperCase() ||
    user.email?.charAt(0).toUpperCase() ||
    "U";

  return (
    <div
      className={`flex items-center gap-3 rounded-xl ${
        open ? "px-3.5 py-3 justify-start" : "px-0 py-3 justify-center"
      }`}
      style={{
        background: "linear-gradient(135deg, rgba(16,185,129,0.08), rgba(79,70,229,0.08))",
        border: "1.5px solid rgba(16,185,129,0.15)",
      }}
    >
      {/* Avatar */}
      <div
        className="flex size-9 shrink-0 items-center justify-center rounded-xl text-white text-sm font-bold shadow-md"
        style={{ background: "linear-gradient(135deg, #F59E0B, #F97316)" }}
      >
        {initial}
      </div>

      {/* Name + Email (expanded only) */}
      {open && (
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-primary-800 truncate">
            {user.user_metadata?.display_name || "User"}
          </div>
          <div className="text-xs text-text-muted truncate">
            {user.email}
          </div>
        </div>
      )}
    </div>
  );
}
