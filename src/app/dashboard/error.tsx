"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

interface DashboardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Route-level error boundary for all /dashboard pages so unexpected runtime
 * exceptions render a recoverable workspace fallback instead of crashing the app.
 */
export default function DashboardError({ error, reset }: DashboardErrorProps) {
  useEffect(() => {
    console.error("Dashboard runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-border-default rounded-3xl p-8 shadow-sm text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
          <AlertTriangle size={28} />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-black text-text-primary tracking-tight">
            Something went wrong
          </h2>
          <p className="text-sm text-text-secondary font-medium leading-relaxed">
            An unexpected error interrupted this workspace view. Your saved data is safe—try reloading this view or returning to your dashboard overview.
          </p>
          {error.digest && (
            <p className="text-[11px] font-mono text-text-muted pt-1">
              Reference ID: {error.digest}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-plum-700 hover:bg-plum-800 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <RotateCcw size={14} /> Try Again
          </button>
          <Link
            href="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-border-default bg-surface-sunken hover:bg-cream-200 text-text-primary text-xs font-bold transition-colors no-underline"
          >
            <Home size={14} /> Dashboard Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
