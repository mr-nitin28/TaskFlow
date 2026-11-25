"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Search, Menu } from "lucide-react";
import NotificationCenter from "@/components/layout/NotificationCenter";

interface TopBarProps {
  onMobileMenuClick?: () => void;
}

export default function TopBar({ onMobileMenuClick }: TopBarProps) {
  const { user } = useAuth();
  const [globalSearch, setGlobalSearch] = useState("");

  const initials = user?.email
    ? user.email.substring(0, 2).toUpperCase()
    : "G";

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-border-default px-4 sm:px-8 flex items-center justify-between shadow-2xs">
      {/* Mobile Hamburger & Search */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMobileMenuClick}
          className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-[#5D1C6A] hover:bg-[#FFF1D3]/50 transition-colors cursor-pointer"
        >
          <Menu size={20} />
        </button>

        {/* Global Search Bar */}
        <div className="relative w-48 sm:w-80">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Quick search workspace..."
            className="w-full pl-10 pr-4 py-2 bg-surface-sunken border border-border-default rounded-2xl text-xs font-semibold text-[#2D0A35] placeholder:text-text-muted focus:outline-none focus:border-[#5D1C6A] focus:bg-white focus:ring-2 focus:ring-[#5D1C6A]/10 transition-all"
          />
        </div>
      </div>

      {/* Right Controls: Notifications & User Profile */}
      <div className="flex items-center gap-3">
        {/* Real-time Notification Dropdown */}
        <NotificationCenter />

        {/* Divider */}
        <div className="h-6 w-px bg-border-default" />

        {/* User Profile Badge */}
        <div className="flex items-center gap-2.5 cursor-pointer p-1 rounded-2xl hover:bg-surface-sunken transition-colors">
          <div className="w-9 h-9 rounded-2xl bg-linear-to-tr from-[#5D1C6A] to-[#CA5995] text-white font-black text-xs flex items-center justify-center shadow-xs">
            {initials}
          </div>
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-xs font-extrabold text-[#2D0A35] leading-tight truncate max-w-32.5">
              {user?.email ? user.email.split("@")[0] : "Guest User"}
            </span>
            <span className="text-[10px] font-bold text-text-secondary capitalize">
              {user ? "Pro Workspace" : "Guest Mode"}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
