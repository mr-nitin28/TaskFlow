"use client";

import { motion } from "framer-motion";
import { format } from "date-fns";
import { TableProperties, Star, Pin, Archive } from "lucide-react";
import { Sheet } from "@/types";

interface SheetStatsBarProps {
  sheets: Sheet[];
  filteredCount: number;
}

export default function SheetStatsBar({ sheets, filteredCount }: SheetStatsBarProps) {
  const totalSheets = sheets.length;
  const activeSheets = sheets.filter((s) => s.status === "active").length;
  const pinnedSheets = sheets.filter((s) => s.isPinned).length;
  const favoriteSheets = sheets.filter((s) => s.isFavorite).length;
  const archivedSheets = sheets.filter((s) => s.status === "archived").length;
  const latestSheet = sheets.length > 0 ? sheets[0] : null;

  const stats = [
    { label: "Active", value: activeSheets, icon: TableProperties, color: "#10B981", bg: "rgba(16,185,129,0.08)" },
    { label: "Pinned", value: pinnedSheets, icon: Pin, color: "#10B981", bg: "rgba(16,185,129,0.12)" },
    { label: "Favorites", value: favoriteSheets, icon: Star, color: "#F59E0B", bg: "rgba(245,158,11,0.08)" },
    { label: "Archived", value: archivedSheets, icon: Archive, color: "#94A3B8", bg: "rgba(148,163,184,0.08)" },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 md:gap-5 mb-6 mt-2">
      {/* ── Dark Activity Card ────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="md:col-span-2 bg-[#0b1021] rounded-2xl p-6 shadow-md flex flex-col justify-between relative overflow-hidden min-h-[150px]"
      >
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-full bg-secondary-500/20 flex items-center justify-center">
              <svg className="w-4 h-4 text-secondary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <span className="text-[11px] font-bold text-gray-400 tracking-wider uppercase">Sheets Overview</span>
          </div>
          <h3 className="text-white text-3xl font-bold mt-1 tracking-tight">
            {totalSheets}
            <span className="text-sm font-semibold text-gray-400 ml-2">{totalSheets === 1 ? "Sheet" : "Sheets"}</span>
          </h3>
          {latestSheet ? (
            <p className="text-gray-400 text-sm font-medium mt-1.5">
              Last updated: {format(latestSheet.updatedAt, "MMM d, yyyy")}
            </p>
          ) : (
            <p className="text-gray-400 text-sm font-medium mt-1.5">Create your first sheet</p>
          )}
        </div>
        <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-secondary-500/10 rounded-full blur-2xl" />
        <div className="absolute right-12 top-4 w-20 h-20 bg-secondary-600/5 rounded-full blur-xl" />
      </motion.div>

      {/* ── Mini Stat Cards ───────────────────────── */}
      <div className="md:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 * (i + 1) }}
            className="bg-white rounded-2xl p-4 md:p-5 shadow-sm border border-gray-100 flex flex-col justify-between min-h-[120px]"
          >
            <div
              className="flex items-center justify-center size-9 rounded-xl"
              style={{ backgroundColor: s.bg }}
            >
              <s.icon size={17} style={{ color: s.color }} />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-gray-900 tracking-tight leading-none">{s.value}</div>
              <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mt-1">{s.label}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
