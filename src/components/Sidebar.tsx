"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    LayoutDashboard, CheckSquare, FileText, Settings, Grid,
    LogOut, LogIn, UserPlus, ChevronLeft, ChevronRight, X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useEffect } from "react";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { useAppStore } from "@/store/useAppStore";

const nav = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard", color: "#4f6ef7" },
    { icon: CheckSquare, label: "Tasks", href: "/dashboard/tasks", color: "#22c55e" },
    { icon: FileText, label: "Notes", href: "/dashboard/notes", color: "#a855f7" },
    { icon: Grid, label: "Sheets", href: "/dashboard/sheets", color: "#ec4899" },
    { icon: Settings, label: "Settings", href: "/dashboard/settings", color: "#f59e0b" },
];

interface SidebarProps {
    mobileOpen?: boolean;
    onMobileClose?: () => void;
}

export default function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
    const pathname = usePathname();
    const router = useRouter();
    const { user, logout } = useAuth();
    const isMobile = useIsMobile();
    const desktopOpen = useAppStore((state) => state.isSidebarOpen);
    const toggleDesktopOpen = useAppStore((state) => state.toggleSidebar);

    // On mobile, always render expanded; close drawer on nav
    const open = isMobile ? true : desktopOpen;
    const w = isMobile ? 280 : (open ? 260 : 76);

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
        <aside style={{
            width: w, minWidth: w, height: "100vh", display: "flex", flexDirection: "column" as const,
            background: "#ffffff", borderRight: isMobile ? "none" : "1.5px solid #e5e7ee",
            transition: "all 280ms cubic-bezier(.4,0,.2,1)", overflow: "hidden", flexShrink: 0,
        }}>
            {/* Header */}
            <div style={{
                display: "flex", alignItems: "center",
                justifyContent: open ? "space-between" : "center",
                padding: open ? "20px 18px" : "20px 0",
                borderBottom: "1.5px solid #e5e7ee", minHeight: 68,
            }}>
                {open && (
                    <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                        <div style={{
                            width: 36, height: 36, borderRadius: 11,
                            background: "linear-gradient(135deg, #4f6ef7 0%, #a855f7 100%)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            boxShadow: "0 4px 12px rgba(79,110,247,0.3)",
                        }}><CheckSquare size={17} color="#fff" /></div>
                        <span style={{ fontWeight: 800, fontSize: 18, color: "#1e2330", letterSpacing: "-0.02em" }}>TaskFlow</span>
                    </div>
                )}
                {isMobile ? (
                    <button onClick={onMobileClose} style={{
                        width: 30, height: 30, borderRadius: 8, border: "1.5px solid #e5e7ee",
                        background: "#f7f8fb", display: "flex", alignItems: "center",
                        justifyContent: "center", cursor: "pointer", color: "#8b919e", flexShrink: 0,
                    }}>
                        <X size={15} />
                    </button>
                ) : (
                    <button onClick={toggleDesktopOpen} style={{
                        width: 30, height: 30, borderRadius: 8, border: "1.5px solid #e5e7ee",
                        background: "#f7f8fb", display: "flex", alignItems: "center",
                        justifyContent: "center", cursor: "pointer", color: "#8b919e", flexShrink: 0,
                    }}>
                        {desktopOpen ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
                    </button>
                )}
            </div>

            {/* User / Guest Area */}
            <div style={{ padding: open ? "16px 14px 10px" : "16px 10px 10px" }}>
                {user ? (
                    <div style={{
                        display: "flex", alignItems: "center", gap: 11,
                        padding: open ? "12px 14px" : "12px 0", borderRadius: 14,
                        background: "linear-gradient(135deg, #f0f3ff 0%, #f5f0ff 100%)",
                        border: "1.5px solid #e8e5f5",
                        justifyContent: open ? "flex-start" : "center",
                    }}>
                        <div style={{
                            width: 38, height: 38, borderRadius: 12, flexShrink: 0,
                            background: "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            color: "#fff", fontWeight: 700, fontSize: 15,
                            boxShadow: "0 3px 10px rgba(245,158,11,0.3)",
                        }}>
                            {user.user_metadata?.display_name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || "U"}
                        </div>
                        {open && (
                            <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ fontWeight: 700, fontSize: 14, color: "#1e2330", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                    {user.user_metadata?.display_name || "User"}
                                </div>
                                <div style={{ fontSize: 12, color: "#8b919e", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                    {user.email}
                                </div>
                            </div>
                        )}
                    </div>
                ) : open ? (
                    <div style={{
                        padding: "14px 16px", borderRadius: 14,
                        background: "linear-gradient(135deg, #eef1ff 0%, #f3eeff 100%)",
                        border: "1.5px solid #ddd8f3",
                    }}>
                        <div style={{ fontWeight: 700, fontSize: 13, color: "#1e2330", marginBottom: 3 }}>Welcome, Guest!</div>
                        <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 14, lineHeight: 1.5 }}>Sign up to save your work permanently</div>
                        <Link href="/signup" style={{
                            display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                            padding: "10px 0", borderRadius: 10, fontSize: 13, fontWeight: 700,
                            background: "linear-gradient(135deg, #4f6ef7 0%, #6366f1 100%)", color: "#fff",
                            textDecoration: "none", boxShadow: "0 3px 10px rgba(79,110,247,0.3)",
                            marginBottom: 8,
                        }}>
                            <UserPlus size={14} /> Sign Up Free
                        </Link>
                        <Link href="/login" style={{
                            display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                            padding: "9px 0", borderRadius: 10, fontSize: 13, fontWeight: 600,
                            background: "#ffffff", color: "#5a6170", textDecoration: "none",
                            border: "1.5px solid #e5e7ee",
                        }}>
                            <LogIn size={14} /> Log In
                        </Link>
                    </div>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
                        <Link href="/signup" title="Sign Up" style={{
                            width: 40, height: 40, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center",
                            background: "linear-gradient(135deg, #4f6ef7 0%, #6366f1 100%)", color: "#fff",
                            textDecoration: "none", boxShadow: "0 3px 10px rgba(79,110,247,0.25)",
                        }}><UserPlus size={17} /></Link>
                        <Link href="/login" title="Log In" style={{
                            width: 40, height: 40, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center",
                            background: "#f7f8fb", color: "#8b919e", textDecoration: "none", border: "1.5px solid #e5e7ee",
                        }}><LogIn size={17} /></Link>
                    </div>
                )}
            </div>

            {/* Nav */}
            <nav style={{ flex: 1, padding: "6px 10px", overflow: "auto" }}>
                {nav.map((item) => {
                    const active = pathname === item.href;
                    return (
                        <Link key={item.href} href={item.href} style={{
                            display: "flex", alignItems: "center", gap: 12,
                            padding: open ? "11px 16px" : "11px 0", margin: "3px 0", borderRadius: 12,
                            textDecoration: "none", transition: "all 180ms ease",
                            background: active ? `${item.color}14` : "transparent",
                            color: active ? item.color : "#5a6170",
                            fontWeight: active ? 700 : 500, fontSize: 14,
                            justifyContent: open ? "flex-start" : "center",
                            position: "relative", borderLeft: active ? `3px solid ${item.color}` : "3px solid transparent",
                        }}>
                            <item.icon size={19} style={{ flexShrink: 0 }} />
                            {open && <span>{item.label}</span>}
                        </Link>
                    );
                })}
            </nav>

            {/* Logout */}
            {user && (
                <div style={{ padding: "10px 10px 18px", borderTop: "1.5px solid #e5e7ee" }}>
                    <button onClick={async () => { await logout(); router.push("/dashboard"); }} style={{
                        display: "flex", alignItems: "center", gap: 10, width: "100%",
                        padding: open ? "11px 16px" : "11px 0", borderRadius: 12, border: "none", cursor: "pointer",
                        background: "#fef2f2", color: "#ef4444", fontWeight: 700, fontSize: 13,
                        justifyContent: open ? "flex-start" : "center",
                    }}>
                        <LogOut size={18} />{open && <span>Logout</span>}
                    </button>
                </div>
            )}
        </aside>
    );

    // Mobile: render as overlay drawer
    if (isMobile) {
        return (
            <>
                {/* Backdrop */}
                {mobileOpen && (
                    <div
                        onClick={onMobileClose}
                        style={{
                            position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
                            zIndex: 998, transition: "opacity 250ms ease",
                        }}
                    />
                )}
                {/* Drawer */}
                <div style={{
                    position: "fixed", top: 0, left: 0, bottom: 0,
                    zIndex: 999, transform: mobileOpen ? "translateX(0)" : "translateX(-100%)",
                    transition: "transform 280ms cubic-bezier(.4,0,.2,1)",
                    boxShadow: mobileOpen ? "4px 0 24px rgba(0,0,0,0.12)" : "none",
                }}>
                    {sidebarContent}
                </div>
            </>
        );
    }

    // Desktop: render inline
    return sidebarContent;
}
