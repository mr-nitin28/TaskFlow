"use client";

import { motion } from "framer-motion";
import { format } from "date-fns";
import { FileText, Star, Pin, Archive } from "lucide-react";
import { Note } from "@/types";

interface NoteStatsBarProps {
  notes: Note[];
  filteredCount: number;
}

export default function NoteStatsBar({ notes, filteredCount }: NoteStatsBarProps) {
  const totalNotes = notes.length;
  const activeNotes = notes.filter((n) => n.status === "active").length;
  const pinnedNotes = notes.filter((n) => n.isPinned).length;
  const favoriteNotes = notes.filter((n) => n.isFavorite).length;
  const archivedNotes = notes.filter((n) => n.status === "archived").length;
  const latestNote = notes.length > 0 ? notes[0] : null;

  const stats = [
    { label: "Active", value: activeNotes, icon: FileText, color: "#5D1C6A", bg: "bg-[#F9F0FB]" },
    { label: "Pinned", value: pinnedNotes, icon: Pin, color: "#CA5995", bg: "bg-[#FDF2F8]" },
    { label: "Favorites", value: favoriteNotes, icon: Star, color: "#FFB090", bg: "bg-[#FFF6F0]" },
    { label: "Archived", value: archivedNotes, icon: Archive, color: "#7A4B85", bg: "bg-[#FAF6EE]" },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 md:gap-5 mb-6 mt-2">
      {/* ── Dark Activity Card ────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="md:col-span-2 bg-[#2D0A35] rounded-3xl p-6 shadow-md flex flex-col justify-between relative overflow-hidden min-h-[150px]"
      >
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-full bg-[#CA5995]/20 flex items-center justify-center text-[#FFB090]">
              <FileText size={15} />
            </div>
            <span className="text-[11px] font-bold text-purple-200/80 tracking-wider uppercase">Notes Overview</span>
          </div>
          <h3 className="text-white text-3xl font-black mt-1 tracking-tight">
            {totalNotes}
            <span className="text-sm font-semibold text-purple-200/70 ml-2">{totalNotes === 1 ? "Note" : "Notes"}</span>
          </h3>
          {latestNote ? (
            <p className="text-purple-200/80 text-xs font-semibold mt-1.5">
              Last updated: {format(latestNote.updatedAt, "MMM d, yyyy")}
            </p>
          ) : (
            <p className="text-purple-200/70 text-xs font-semibold mt-1.5">Create your first note</p>
          )}
        </div>
        <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-[#CA5995]/20 rounded-full blur-2xl" />
        <div className="absolute right-12 top-4 w-20 h-20 bg-[#5D1C6A]/20 rounded-full blur-xl" />
      </motion.div>

      {/* ── 3 Stat Cards ──────────────────────────── */}
      <div className="md:col-span-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map((s, idx) => {
          const Icon = s.icon;
          return (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 * (idx + 1) }}
              className="bg-white rounded-3xl p-4 border border-[#EFE4D6] shadow-xs flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-[#7A4B85] uppercase tracking-wider">{s.label}</span>
                <div className={`p-2 rounded-2xl ${s.bg}`} style={{ color: s.color }}>
                  <Icon size={15} />
                </div>
              </div>
              <div className="text-2xl font-black text-[#2D0A35] mt-3">{s.value}</div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
