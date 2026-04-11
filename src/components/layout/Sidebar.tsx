"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight, X, LogOut } from "lucide-react";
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
        background: "#0b1021",
        borderRight: isMobile ? "none" : "1px solid #1a1f32",
      }}
    >
      {/* ── Header ── */}
      <div
        className={`flex items-center min-h-[80px] ${
          open ? "justify-between px-7 py-6" : "justify-center py-6"
        }`}
      >
        {open && (
          <div className="flex flex-col gap-1">
            <span className="text-xl font-bold text-white tracking-tight">TaskFlow</span>
            <span className="text-[10px] font-semibold text-gray-500 tracking-wider uppercase">
              Premium Workspace
            </span>
          </div>
        )}
        {isMobile ? (
          <button
            onClick={onMobileClose}
            className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-primary-700 bg-primary-800 cursor-pointer text-primary-400"
          >
            <X size={15} />
          </button>
        ) : (
          <button
            onClick={onToggleDesktop}
            className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-primary-700 bg-primary-800 cursor-pointer text-primary-400 hover:text-white transition-colors"
          >
            {desktopOpen ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
          </button>
        )}
      </div>

      {/* ── Navigation ── */}
      <SidebarNav open={open} />

      {/* ── Help & Logout ── */}
      <div className="px-4 pb-6 pt-4 mt-auto border-t border-[#1a1f32] flex flex-col gap-2">
        <Link
          href="/dashboard"
          className={`flex items-center gap-3 w-full rounded-xl cursor-pointer
            text-gray-400 font-medium text-sm transition-colors hover:text-white
            ${open ? "py-2.5 justify-start px-2" : "py-2.5 justify-center"}`}
        >
          <HelpCircle size={19} />
          {open && <span>Help</span>}
        </Link>
        
        {user ? (
          <button
            onClick={async () => { await logout(); router.push("/dashboard"); }}
            className={`flex items-center gap-3 w-full rounded-xl bg-transparent border-none cursor-pointer
              text-gray-400 font-medium text-sm transition-colors hover:text-white
              ${open ? "py-2.5 justify-start px-2" : "py-2.5 justify-center"}`}
          >
            <LogOut size={19} />
            {open && <span>Logout</span>}
          </button>
        ) : (
          <div className={`mt-1 ${open ? "p-3.5 bg-gradient-to-br from-secondary-500/10 to-secondary-600/10 rounded-xl border border-secondary-500/20" : ""}`}>
            {open ? (
              <div className="flex flex-col gap-3">
                <p className="text-[12px] leading-tight text-center text-secondary-200/80 font-medium">
                  Sign in to sync your workspace across devices.
                </p>
                <Link
                  href="/login"
                  className="flex items-center justify-center w-full py-2.5 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white font-bold text-sm transition-colors shadow-md shadow-secondary-500/20"
                >
                  Sign In
                </Link>
              </div>
            ) : (
              <Link
                href="/login"
                className="flex items-center justify-center size-10 mx-auto rounded-xl bg-secondary-500/20 text-secondary-400 hover:bg-secondary-500 hover:text-white transition-all border border-secondary-500/30"
                title="Sign In"
              >
                <LogOut size={18} className="rotate-180" />
              </Link>
            )}
          </div>
        )}
      </div>
    </aside>
  );

  // ── Mobile: overlay drawer ──
  if (isMobile) {
    return (
      <>
        {mobileOpen && (
          <div
            onClick={onMobileClose}
            className="fixed inset-0 bg-black/40 z-[998] transition-opacity duration-250"
          />
        )}
        <div
          className="fixed top-0 left-0 bottom-0 z-[999] transition-transform duration-300 ease-[cubic-bezier(.4,0,.2,1)]"
          style={{
            transform: mobileOpen ? "translateX(0)" : "translateX(-100%)",
            boxShadow: mobileOpen ? "4px 0 24px rgba(0,0,0,0.12)" : "none",
          }}
        >
          {sidebarContent}
        </div>
      </>
    );
  }

  // ── Desktop: inline ──
  return sidebarContent;
}
