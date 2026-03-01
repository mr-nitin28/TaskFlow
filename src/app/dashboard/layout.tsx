"use client";

import { useState } from "react";
import { Menu, CheckSquare } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import { useIsMobile } from "@/hooks/useMediaQuery";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const isMobile = useIsMobile();
    const [drawerOpen, setDrawerOpen] = useState(false);

    return (
        <div style={{ display: "flex", height: "100vh", background: "var(--bg)" }}>
            <Sidebar mobileOpen={drawerOpen} onMobileClose={() => setDrawerOpen(false)} />
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
                {/* Mobile top bar with hamburger */}
                {isMobile && (
                    <div style={{
                        display: "flex", alignItems: "center", gap: 12,
                        padding: "14px 16px", background: "#ffffff",
                        borderBottom: "1.5px solid #e5e7ee",
                        position: "sticky", top: 0, zIndex: 50,
                    }}>
                        <button
                            onClick={() => setDrawerOpen(true)}
                            style={{
                                width: 38, height: 38, borderRadius: 10, border: "1.5px solid #e5e7ee",
                                background: "#f7f8fb", display: "flex", alignItems: "center",
                                justifyContent: "center", cursor: "pointer", color: "#5a6170", flexShrink: 0,
                            }}
                        >
                            <Menu size={18} />
                        </button>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{
                                width: 30, height: 30, borderRadius: 9,
                                background: "linear-gradient(135deg, #4f6ef7 0%, #a855f7 100%)",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                boxShadow: "0 2px 8px rgba(79,110,247,0.25)",
                            }}>
                                <CheckSquare size={14} color="#fff" />
                            </div>
                            <span style={{ fontWeight: 800, fontSize: 16, color: "#1e2330", letterSpacing: "-0.02em" }}>TaskFlow</span>
                        </div>
                    </div>
                )}
                <main style={{
                    flex: 1, minWidth: 0, overflowY: "auto", overflowX: "hidden",
                    padding: isMobile ? "20px 12px" : "28px 32px",
                }}>
                    {children}
                </main>
            </div>
        </div>
    );
}
