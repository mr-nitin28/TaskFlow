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
    <nav className="flex-1 overflow-auto px-3 py-2 flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`
              flex items-center gap-3 rounded-xl no-underline transition-all duration-150 relative
              ${open ? "px-4 py-2.5 justify-start" : "px-0 py-2.5 justify-center"}
              ${active ? "bg-[#1a1f32] text-white font-semibold" : "text-gray-400 hover:bg-[#1a1f32]/50 hover:text-white font-medium"}
            `}
            style={{ fontSize: 14 }}
          >
            {/* Active Left Border */}
            {active && (
              <div className="absolute left-0 top-[20%] bottom-[20%] w-1 rounded-r-full bg-secondary-500" />
            )}
            
            <item.icon size={19} className="shrink-0" />
            {open && <span>{item.label}</span>}
          </Link>
        );
      })}

      {/* New Project Button */}
      {open && (
        <div className="mt-6 px-1">
          <button className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#1c2333] hover:bg-[#252d43] text-white text-sm font-semibold transition-colors border border-gray-800">
            <span className="text-gray-400">+</span> New Project
          </button>
        </div>
      )}
    </nav>
  );
}
