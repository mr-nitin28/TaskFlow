"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight, X, LogOut, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useEffect } from "react";
import { useIsMobile } from "@/hooks/useMediaQuery";
import SidebarNav from "./SidebarNav";
import { HelpCircle } from "lucide-react";

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  desktopOpen?: boolean;
  onToggleDesktop?: () => void;
}

export default function Sidebar({
  mobileOpen,
  onMobileClose,
  desktopOpen = true,
  onToggleDesktop,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const isMobile = useIsMobile();

  const open = isMobile ? true : desktopOpen;
  const w = isMobile ? 280 : open ? 260 : 76;

  // Close mobile drawer on route change
  useEffect(() => {
    if (isMobile && onMobileClose) onMobileClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Prevent body scroll when mobile drawer is open
  useEffect(() => {
    if (isMobile && mobileOpen) {
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [isMobile, mobileOpen]);

  const sidebarContent = (
    <aside
      className="flex flex-col h-[100dvh] overflow-hidden shrink-0 transition-all duration-300 ease-[cubic-bezier(.4,0,.2,1)]"
      style={{
        width: w,
        minWidth: w,
        background: "#2D0A35",
        borderRight: isMobile ? "none" : "1px solid #3D1047",
      }}
    >
      {/* ── Header ── */}
      <div
        className={`flex items-center min-h-[80px] ${
          open ? "justify-between px-7 py-6" : "justify-center py-6"
        }`}
      >
        {open && (
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-[#5D1C6A] to-[#CA5995] flex items-center justify-center text-white shadow-xs">
                <Sparkles size={15} />
              </div>
              <span className="text-xl font-black text-white tracking-tight">TaskFlow</span>
            </div>
            <span className="text-[10px] font-bold text-[#FFB090] tracking-wider uppercase pl-9">
              Royal Workspace
            </span>
          </div>
        )}
        {isMobile ? (
          <button
            onClick={onMobileClose}
            className="flex size-7 shrink-0 items-center justify-center rounded-xl border border-purple-800 bg-[#3D1047] cursor-pointer text-purple-200"
          >
            <X size={15} />
          </button>
        ) : (
          <button
            onClick={onToggleDesktop}
            className="flex size-7 shrink-0 items-center justify-center rounded-xl border border-purple-800 bg-[#3D1047] cursor-pointer text-purple-200 hover:text-white hover:bg-[#5D1C6A] transition-colors"
          >
            {desktopOpen ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
          </button>
        )}
      </div>

      {/* ── Navigation ── */}
      <SidebarNav open={open} />

      {/* ── Help & Logout ── */}
      <div className="px-4 pb-6 pt-4 mt-auto border-t border-[#3D1047] flex flex-col gap-2">
        <Link
          href="/help"
          className={`flex items-center gap-3 w-full rounded-xl cursor-pointer
            text-purple-300/70 font-medium text-sm transition-colors hover:text-white hover:bg-[#3D1047]
            ${open ? "py-2.5 justify-start px-3" : "py-2.5 justify-center"}`}
        >
          <HelpCircle size={19} />
          {open && <span>Help</span>}
        </Link>
        <button
          onClick={() => logout()}
          className={`flex items-center gap-3 w-full rounded-xl cursor-pointer
            text-rose-400 font-medium text-sm transition-colors hover:bg-rose-950/40 hover:text-rose-300
            ${open ? "py-2.5 justify-start px-3" : "py-2.5 justify-center"}`}
        >
          <LogOut size={19} />
          {open && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );

  if (isMobile) {
    if (!mobileOpen) return null;
    return (
      <div className="fixed inset-0 z-50 flex">
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={onMobileClose} />
        <div className="relative z-10">{sidebarContent}</div>
      </div>
    );
  }

  return sidebarContent;
}
