"use client";

import Sidebar from "@/components/Sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <div style={{ display: "flex", height: "100vh", background: "var(--bg)" }}>
            <Sidebar />
            <main style={{ flex: 1, minWidth: 0, overflowY: "auto", padding: "28px 32px" }}>
                {children}
            </main>
        </div>
    );
}
