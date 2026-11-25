"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, type NavSection } from "@/lib/constants";

interface SidebarNavProps {
  open: boolean;
}

const SECTION_LABELS: Record<NavSection, string> = {
  workspace: "Workspace",
  quality: "Quality & Risk",
  organization: "Organization",
};

export default function SidebarNav({ open }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main workspace navigation"
      className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-1"
    >
      {NAV_ITEMS.map((item, index) => {
        const isFirst = index === 0;
        const prevSection = index > 0 ? NAV_ITEMS[index - 1].section : null;
        const showHeader = isFirst || item.section !== prevSection;

        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <div key={item.href} className="flex flex-col gap-1">
            {showHeader && !isFirst && (
              open ? (
                <div className="px-4 pt-3 pb-1 text-[10px] font-extrabold uppercase tracking-widest text-[#FFB090]/75 select-none">
                  {SECTION_LABELS[item.section]}
                </div>
              ) : (
                <div className="h-px bg-[#3D1047] mx-2 my-1.5" aria-hidden="true" />
              )
            )}
            {showHeader && isFirst && open && (
              <div className="px-4 pt-0.5 pb-1 text-[10px] font-extrabold uppercase tracking-widest text-purple-300/50 select-none">
                {SECTION_LABELS[item.section]}
              </div>
            )}

            <Link
              href={item.href}
              title={!open ? item.label : undefined}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={`
                flex items-center gap-3.5 rounded-2xl no-underline transition-all duration-150 relative group overflow-hidden
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB090]
                ${open ? "px-4 py-2.5 justify-start" : "px-0 py-3 justify-center"}
                ${
                  active
                    ? "bg-[#5D1C6A] text-white font-bold shadow-md shadow-[#5D1C6A]/20"
                    : "text-purple-200/75 hover:bg-[#3D1047] hover:text-white font-medium"
                }
              `}
              style={{ fontSize: 14 }}
            >
              {/* Active Rose Orchid Left Pill Bar */}
              {active && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 rounded-r-full bg-[#CA5995] shadow-sm shadow-[#CA5995]/50" />
              )}

              <item.icon
                size={19}
                className={`shrink-0 transition-colors ${
                  active ? "text-[#FFB090]" : "text-purple-300/65 group-hover:text-purple-100"
                }`}
              />
              {open && <span className="truncate">{item.label}</span>}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
