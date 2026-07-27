"use client";

import { useAuth } from "@/context/AuthContext";
import { Settings } from "lucide-react";
import Link from "next/link";
import NotificationCenter from "@/components/layout/NotificationCenter";

export default function TopBar() {
  const { user } = useAuth();

  return (
    <header className="flex items-center justify-between h-[76px] px-4 sm:px-8 bg-white border-b border-slate-200/80 shrink-0 shadow-xs">
      {/* Left side: Avatar and Workspace Name */}
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        <div className="flex items-center justify-center size-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white font-extrabold text-[15px] shadow-sm shadow-emerald-500/20 shrink-0">
          {user ? (user.user_metadata?.display_name?.charAt(0).toUpperCase() || "U") : "G"}
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-[15px] font-extrabold text-slate-900 leading-tight tracking-tight truncate">
            {user ? `${user.user_metadata?.display_name || user.email}'s Workspace` : "Guest Workspace"}
          </span>
          {!user ? (
            <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
              Guest Mode — Local Browser Storage
            </span>
          ) : (
            <span className="text-[11px] font-semibold text-slate-400">
              Cloud Synced & Protected
            </span>
          )}
        </div>
      </div>

      {/* Center: Search / Empty spacer */}
      <div className="hidden md:flex flex-1 justify-center max-w-md"></div>

      {/* Right side: Notifications & Settings */}
      <div className="flex items-center justify-end gap-3 shrink-0">
        <NotificationCenter />
        <Link
          href="/dashboard/settings"
          className="flex items-center justify-center size-10 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-all border border-slate-200/60"
          aria-label="Settings"
        >
          <Settings size={18} />
        </Link>
      </div>
    </header>
  );
}
