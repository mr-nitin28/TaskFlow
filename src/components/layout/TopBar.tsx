"use client";

import { useAuth } from "@/context/AuthContext";
import { Bell, User, Settings } from "lucide-react";
import Link from "next/link";

export default function TopBar() {
  const { user } = useAuth();

  return (
    <header className="flex items-center justify-between h-[80px] px-8 bg-white border-b border-gray-100 shrink-0">
      {/* Left side: Avatar and Workspace Name */}
      <div className="flex items-center gap-3 w-1/3">
        <div className="flex items-center justify-center size-9 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-500 text-white font-extrabold text-[15px] shadow-sm">
          {user ? (user.user_metadata?.display_name?.charAt(0).toUpperCase() || "U") : "G"}
        </div>
        <div className="flex flex-col">
          <span className="text-[15px] font-extrabold text-gray-900 leading-tight tracking-tight">
            {user ? `${user.user_metadata?.display_name}'s Workspace` : "Guest Workspace"}
          </span>
          {!user && (
            <span className="text-[11.5px] font-semibold text-gray-400">
              Local only — Not synced
            </span>
          )}
        </div>
      </div>

      {/* Center: Empty */}
      <div className="flex-1 flex justify-center max-w-md w-1/3"></div>

      {/* Right side: Notifications & Avatar */}
      <div className="flex items-center justify-end gap-5 w-1/3">
        <button className="text-gray-400 hover:text-gray-900 transition-colors">
          <Settings size={20} />
        </button>
        <button className="relative text-gray-400 hover:text-gray-900 transition-colors">
          <Bell size={20} />
          {/* Notification Dot */}
          <span className="absolute top-0 right-0 size-2 rounded-full bg-emerald-500 border-2 border-white translate-x-1/4 -translate-y-1/4"></span>
        </button>
        {user ? (
          <button className="flex items-center justify-center size-9 rounded-xl bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200 transition-all ml-1">
            <User size={18} />
          </button>
        ) : (
          <Link href="/login" className="ml-1 flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 font-bold text-[13px] hover:bg-indigo-100 transition-colors border border-indigo-100 shadow-sm">
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
}
