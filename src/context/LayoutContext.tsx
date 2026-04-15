"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

/**
 * LayoutContext allows child pages (e.g. Sheets) to coordinate with
 * the DashboardLayout — collapsing the sidebar or entering fullscreen.
 */
interface LayoutContextValue {
  /** Whether the sidebar should be collapsed to give more workspace */
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;

  /** When true, sidebar + topbar are hidden; main area fills 100vw × 100vh */
  isFullscreen: boolean;
  enterFullscreen: () => void;
  exitFullscreen: () => void;
}

const LayoutContext = createContext<LayoutContextValue | null>(null);

export function LayoutProvider({ children }: { children: ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const enterFullscreen = useCallback(() => setIsFullscreen(true), []);
  const exitFullscreen = useCallback(() => setIsFullscreen(false), []);

  return (
    <LayoutContext.Provider
      value={{ sidebarCollapsed, setSidebarCollapsed, isFullscreen, enterFullscreen, exitFullscreen }}
    >
      {children}
    </LayoutContext.Provider>
  );
}

export function useLayout(): LayoutContextValue {
  const ctx = useContext(LayoutContext);
  if (!ctx) throw new Error("useLayout must be used inside LayoutProvider");
  return ctx;
}
