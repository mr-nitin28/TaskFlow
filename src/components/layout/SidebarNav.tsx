"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/lib/constants";

interface SidebarNavProps {
  open: boolean;
}

export default function SidebarNav({ open }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-1.5">
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`
              flex items-center gap-3.5 rounded-2xl no-underline transition-all duration-150 relative group overflow-hidden
              ${open ? "px-4 py-3 justify-start" : "px-0 py-3 justify-center"}
              ${
                active
                  ? "bg-[#5D1C6A] text-white font-bold shadow-md shadow-[#5D1C6A]/20"
                  : "text-purple-200/70 hover:bg-[#3D1047] hover:text-white font-medium"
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
                active ? "text-[#FFB090]" : "text-purple-300/60 group-hover:text-purple-100"
              }`}
            />
            {open && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
