"use client";

import { useState, useEffect, useRef } from "react";
import Sidebar from "@/components/layout/Sidebar";
import MobileTopBar from "@/components/layout/MobileTopBar";
import TopBar from "@/components/layout/TopBar";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { LayoutProvider, useLayout } from "@/context/LayoutContext";

/** Inner layout that reads LayoutContext.
 *  IMPORTANT: The DOM structure must stay identical regardless of `isFullscreen`
 *  so that React never remounts {children}. We use CSS hiding instead of
 *  conditional rendering to achieve this.
 */
function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
    const isMobile = useIsMobile();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const { sidebarCollapsed, isFullscreen } = useLayout();

    // Sync sidebar with LayoutContext (child pages can collapse it)
    const prevCollapsed = useRef(sidebarCollapsed);
    useEffect(() => {
        if (prevCollapsed.current !== sidebarCollapsed) {
            prevCollapsed.current = sidebarCollapsed;
            setSidebarOpen(!sidebarCollapsed);
        }
    }, [sidebarCollapsed, isFullscreen]);

    return (
        <div className={`flex h-screen w-full overflow-hidden ${
            isFullscreen ? "bg-[#f4f5f7]" : "bg-[var(--color-surface-sunken)]"
        }`}>
            {/* Sidebar — hidden via CSS in fullscreen so children never remount */}
            <div className={isFullscreen ? "hidden" : "contents"}>
                <Sidebar
                    mobileOpen={drawerOpen}
                    onMobileClose={() => setDrawerOpen(false)}
                    desktopOpen={sidebarOpen}
                    onToggleDesktop={() => setSidebarOpen(prev => !prev)}
                />
            </div>
            <div className={`flex flex-1 min-w-0 flex-col ${
                isFullscreen ? "" : "bg-surface-sunken"
            }`}>
                {/* TopBar — hidden via CSS in fullscreen */}
                <div className={isFullscreen ? "hidden" : ""}>
                    {isMobile ? (
                      <MobileTopBar onMenuClick={() => setDrawerOpen(true)} />
                    ) : (
                      <TopBar />
                    )}
                </div>
                <main className={`flex-1 min-w-0 ${
                    isFullscreen
                        ? "overflow-hidden bg-[#f4f5f7]"
                        : "overflow-y-auto overflow-x-hidden p-4 md:px-6 md:py-5 bg-[#f4f5f7]"
                }`}>
                    {children}
                </main>
            </div>
        </div>
    );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <LayoutProvider>
            <DashboardLayoutInner>{children}</DashboardLayoutInner>
        </LayoutProvider>
    );
}
