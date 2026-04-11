"use client";

import { Menu, CheckSquare } from "lucide-react";

interface MobileTopBarProps {
  onMenuClick: () => void;
}

export default function MobileTopBar({ onMenuClick }: MobileTopBarProps) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5 bg-surface border-b border-border-default sticky top-0 z-50">
      <button
        onClick={onMenuClick}
        className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border-default bg-surface-raised cursor-pointer text-text-secondary"
      >
        <Menu size={18} />
      </button>
      <div className="flex items-center gap-2">
        <div
          className="flex size-7 items-center justify-center rounded-lg shadow-sm"
          style={{ background: "linear-gradient(135deg, #10B981, #059669)" }}
        >
          <CheckSquare size={14} color="#fff" />
        </div>
        <span className="text-base font-extrabold text-text-primary tracking-tight">TaskFlow</span>
      </div>
    </div>
  );
}
