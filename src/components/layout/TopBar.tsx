"use client";

import { useAuth } from "@/context/AuthContext";
import { Settings } from "lucide-react";
import Link from "next/link";

export default function TopBar() {
  const { user } = useAuth();

  return (
    <header className="flex items-center justify-between h-[80px] px-4 sm:px-8 bg-white border-b border-gray-100 shrink-0">
      {/* Left side: Avatar and Workspace Name */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="flex items-center justify-center size-9 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-500 text-white font-extrabold text-[15px] shadow-sm shrink-0">
          {user ? (user.user_metadata?.display_name?.charAt(0).toUpperCase() || "U") : "G"}
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-[15px] font-extrabold text-gray-900 leading-tight tracking-tight truncate">
            {user ? `${user.user_metadata?.display_name}'s Workspace` : "Guest Workspace"}
          </span>
          {!user && (
            <span className="text-[11.5px] font-semibold text-gray-400">
              Local only — Not synced
            </span>
          )}
        </div>
      </div>

      {/* Center: Empty — hidden on mobile */}
      <div className="hidden md:flex flex-1 justify-center max-w-md"></div>

      {/* Right side: Settings */}
      <div className="flex items-center justify-end shrink-0">
        <Link
          href="/dashboard/settings"
          className="flex items-center justify-center size-9 rounded-xl text-gray-400 hover:text-gray-900 hover:bg-gray-50 transition-all"
          aria-label="Settings"
        >
          <Settings size={20} />
        </Link>
      </div>
    </header>
  );
}
