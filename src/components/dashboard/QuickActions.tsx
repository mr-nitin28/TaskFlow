"use client";

import Link from "next/link";
import { Plus, FileText, Grid } from "lucide-react";
import { motion } from "framer-motion";

const ACTIONS = [
  {
    href: "/dashboard/tasks",
    title: "New Task",
    desc: "Create and track a new task",
    icon: Plus,
    bgColor: "bg-emerald-500/10",
    iconColor: "text-emerald-500",
  },
  {
    href: "/dashboard/notes",
    title: "New Note",
    desc: "Write a quick note or idea",
    icon: FileText,
    bgColor: "bg-[#f59e0b]/10",
    iconColor: "text-[#f59e0b]",
  },
  {
    href: "/dashboard/sheets",
    title: "New Sheet",
    desc: "Organize data in a spreadsheet",
    icon: Grid,
    bgColor: "bg-primary-700/10",
    iconColor: "text-primary-700",
  },
] as const;

/** Quick-action links for new task / new note / new sheet */
export default function QuickActions() {
  return (
    <motion.div
      className="mb-6 md:mb-8"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35, duration: 0.45 }}
    >
      {/* Section header */}
      <div className="flex items-center gap-2.5 mb-3">
        <h2 className="text-lg font-bold text-gray-900 tracking-tight">Quick Actions</h2>
      </div>

      {/* Action cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {ACTIONS.map((a) => {
          const Icon = a.icon;
          return (
            <Link key={a.href} href={a.href} className="no-underline group">
              <div
                className="flex items-center justify-center gap-3 sm:gap-4 h-full rounded-[16px] border border-gray-100 bg-white py-4 sm:py-5 px-3 sm:px-4 shadow-sm shadow-black/[0.03] transition-all duration-200 hover:shadow-md hover:border-gray-200 hover:-translate-y-0.5"
              >
                <div className={`flex size-10 sm:size-12 shrink-0 items-center justify-center rounded-xl ${a.bgColor}`}>
                  <Icon size={22} className={a.iconColor} strokeWidth={2.5} />
                </div>
                <div className="text-sm sm:text-base font-semibold text-gray-900 whitespace-nowrap">
                  {a.title}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </motion.div>
  );
}
