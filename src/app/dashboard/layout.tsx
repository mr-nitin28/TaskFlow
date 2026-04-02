"use client";

import { useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import MobileTopBar from "@/components/layout/MobileTopBar";
import TopBar from "@/components/layout/TopBar";
import { useIsMobile } from "@/hooks/useMediaQuery";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const isMobile = useIsMobile();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(true);

    return (
        <div className="flex h-screen w-full overflow-hidden bg-[var(--color-surface-sunken)]">
            <Sidebar
                mobileOpen={drawerOpen}
                onMobileClose={() => setDrawerOpen(false)}
                desktopOpen={sidebarOpen}
                onToggleDesktop={() => setSidebarOpen(prev => !prev)}
            />
            <div className="flex flex-1 min-w-0 flex-col bg-surface-sunken">
                {isMobile ? (
                  <MobileTopBar onMenuClick={() => setDrawerOpen(true)} />
                ) : (
                  <TopBar />
                )}
                <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-6 md:px-10 md:py-8 bg-[#f4f5f7]">
                    {children}
                </main>
            </div>
        </div>
    );
}
