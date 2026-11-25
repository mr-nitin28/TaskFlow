"use client";

import "./globals.css";
import { useEffect } from "react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Root-level Next.js error boundary catching critical layout or provider failures.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("Critical application error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-surface-sunken p-6 font-sans text-text-primary">
        <div className="max-w-md w-full bg-white border border-border-default rounded-3xl p-8 shadow-sm text-center space-y-5">
          <h1 className="text-xl font-black tracking-tight">
            Application Recovery
          </h1>
          <p className="text-sm text-text-secondary font-medium leading-relaxed">
            TaskFlow encountered an unexpected startup error. Please try reloading the workspace.
          </p>
          {error.digest && (
            <p className="text-xs font-mono text-text-muted">
              Reference: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-plum-700 text-white text-xs font-bold cursor-pointer hover:bg-plum-800 transition-colors"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
