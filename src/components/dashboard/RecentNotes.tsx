"use client";

import Link from "next/link";
import { FileText, ArrowRight, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { parseContent } from "@/lib/noteHelpers";
import { Note } from "@/types";

interface RecentNotesProps {
  notes: Note[];
}

const containerVariants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const listItemVariants = {
  hidden: { opacity: 0, x: -12 },
  show: { opacity: 1, x: 0, transition: { duration: 0.35, ease: "easeOut" as const } },
};

export default function RecentNotes({ notes }: RecentNotesProps) {
  return (
    <motion.div
      className="rounded-2xl bg-white shadow-[0px_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 overflow-hidden"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.5 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-50/50">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold text-gray-900 tracking-tight">Recent Notes</h2>
        </div>
        <Link href="/dashboard/notes" className="flex items-center gap-1 text-sm font-semibold text-secondary-500 no-underline hover:underline">
          View all
        </Link>
      </div>

      {/* Body */}
      <div className="p-6 bg-gray-50/30">
        {notes.length === 0 ? (
          <div className="flex flex-col items-center py-10">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-gray-50 border border-gray-100 mb-3">
              <FileText size={24} className="text-gray-400" />
            </div>
            <p className="text-sm font-bold text-gray-700">No notes yet</p>
            <p className="text-xs text-gray-500 mt-1">Capture your first idea!</p>
          </div>
        ) : (
          <motion.div className="flex flex-col gap-3" variants={containerVariants} initial="hidden" animate="show">
            {notes.map((note) => {
              const preview = parseContent(note.content).text;
              return (
                <motion.div key={note.id} variants={listItemVariants}>
                  <Link
                    href="/dashboard/notes"
                    className="block rounded-2xl bg-white border border-border-default px-4 py-3 shadow-2xs transition-all duration-200 hover:shadow-xs hover:border-[#CA5995] group"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="text-sm font-extrabold text-[#2D0A35] truncate">{note.title}</div>
                      <ArrowRight size={14} className="text-slate-400 shrink-0 mt-0.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                    {preview && (
                      <div className="text-xs text-text-secondary mt-1 line-clamp-2 leading-relaxed font-medium">{preview}</div>
                    )}
                    <div className="text-[11px] font-bold text-[#5D1C6A] mt-2.5">
                      {note.updatedAt ? format(new Date(note.updatedAt), "MMM d, h:mm a") : ""}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {/* Quick Draft placeholder */}
        <Link
          href="/dashboard/notes"
          className="flex items-center justify-center gap-2 mt-4 rounded-lg border-2 border-dashed border-gray-200 p-3.5 transition-colors hover:border-gray-300 hover:bg-gray-50/50 group"
        >
          <Plus size={18} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
          <span className="text-sm font-semibold text-gray-500 group-hover:text-gray-700 transition-colors">Quick Draft</span>
        </Link>
      </div>
    </motion.div>
  );
}
