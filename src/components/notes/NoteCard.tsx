"use client";

import {
  Trash2, Clock, MoreVertical, Image as ImageIcon, Link as LinkIcon,
  Pin, Star, Archive, RotateCcw, FileEdit,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
import { useState, useRef, useEffect, useCallback } from "react";
import { Note, NoteStatus } from "@/types";
import { NOTE_COLORS, NOTE_STATUS_CONFIG } from "@/lib/constants";
import { parseContent } from "@/lib/noteHelpers";
import type { NoteViewMode } from "./NoteToolbar";

interface NoteCardProps {
  note: Note;
  isSelected: boolean;
  viewMode: NoteViewMode;
  onSelect: (note: Note) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onStatusChange: (id: string, status: NoteStatus) => void;
}

/** Strip HTML tags for plain text preview */
function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
}

export default function NoteCard({
  note, isSelected, viewMode, onSelect, onDelete,
  onTogglePin, onToggleFavorite, onStatusChange,
}: NoteCardProps) {
  const rich = parseContent(note.content);
  const colorInfo = NOTE_COLORS.find((c) => c.value === note.color) ?? NOTE_COLORS[0];
  const statusCfg = NOTE_STATUS_CONFIG[note.status] || NOTE_STATUS_CONFIG.active;
  const preview = stripHtml(rich.text);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  const timeLabel = formatDistanceToNow(note.updatedAt, { addSuffix: true });

  const stopAndRun = useCallback(
    (e: React.MouseEvent, fn: () => void) => {
      e.stopPropagation();
      setMenuOpen(false);
      fn();
    },
    []
  );

  // ── Context menu items ───────────────────────────────
  const menuItems = [
    {
      icon: Pin, label: note.isPinned ? "Unpin" : "Pin",
      color: note.isPinned ? "text-secondary-600" : "text-gray-600",
      hoverBg: note.isPinned ? "hover:bg-secondary-50" : "hover:bg-gray-50",
      action: () => onTogglePin(note.id),
    },
    {
      icon: Star, label: note.isFavorite ? "Unfavorite" : "Favorite",
      color: note.isFavorite ? "text-amber-600" : "text-gray-600",
      hoverBg: note.isFavorite ? "hover:bg-amber-50" : "hover:bg-gray-50",
      action: () => onToggleFavorite(note.id),
    },
    ...(note.status !== "archived"
      ? [{
          icon: Archive, label: "Archive",
          color: "text-gray-600", hoverBg: "hover:bg-gray-50",
          action: () => onStatusChange(note.id, "archived"),
        }]
      : [{
          icon: RotateCcw, label: "Restore",
          color: "text-emerald-600", hoverBg: "hover:bg-emerald-50",
          action: () => onStatusChange(note.id, "active"),
        }]),
    ...(note.status !== "draft"
      ? [{
          icon: FileEdit, label: "Mark as Draft",
          color: "text-amber-600", hoverBg: "hover:bg-amber-50",
          action: () => onStatusChange(note.id, "draft"),
        }]
      : [{
          icon: RotateCcw, label: "Mark Active",
          color: "text-emerald-600", hoverBg: "hover:bg-emerald-50",
          action: () => onStatusChange(note.id, "active"),
        }]),
    {
      icon: Trash2, label: "Delete",
      color: "text-red-600", hoverBg: "hover:bg-red-50",
      action: () => onDelete(note.id),
    },
  ];

  // ── Shared context menu dropdown ─────────────────────
  const MenuDropdown = (
    <AnimatePresence>
      {menuOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -4 }}
          transition={{ duration: 0.15 }}
          className="absolute right-0 top-full mt-1 z-50 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden min-w-[160px] py-1"
        >
          {menuItems.map((item, idx) => (
            <button
              key={item.label}
              onClick={(e) => stopAndRun(e, item.action)}
              className={`flex items-center gap-2.5 w-full px-3.5 py-2 text-sm font-medium ${item.color} ${item.hoverBg} transition-colors cursor-pointer border-none bg-transparent text-left ${
                idx === menuItems.length - 1 ? "border-t border-gray-100 mt-1 pt-2" : ""
              }`}
            >
              <item.icon size={14} /> {item.label}
            </button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );

  // ── Inline action icons (pin + star) ─────────────────
  const InlineActions = (
    <div className="flex items-center gap-0.5 shrink-0">
      {note.isPinned && (
        <div className="flex items-center justify-center size-5">
          <Pin size={12} className="text-secondary-500 fill-secondary-500" />
        </div>
      )}
      {note.isFavorite && (
        <div className="flex items-center justify-center size-5">
          <Star size={12} className="text-amber-500 fill-amber-500" />
        </div>
      )}
    </div>
  );

  // ── LIST VIEW ────────────────────────────────────────
  if (viewMode === "list") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ boxShadow: "0 4px 16px -4px rgba(0,0,0,0.08)" }}
        onClick={() => onSelect(note)}
        className="group relative flex items-center gap-3 md:gap-5 rounded-xl bg-white border cursor-pointer px-5 py-3.5 w-full transition-all duration-200 overflow-hidden shadow-sm hover:shadow-md"
        style={{
          borderTopColor: isSelected ? "#10B981" : "#e5e7eb",
          borderRightColor: isSelected ? "#10B981" : "#e5e7eb",
          borderBottomColor: isSelected ? "#10B981" : "#e5e7eb",
          borderLeftWidth: "4px",
          borderLeftColor: isSelected ? "#10B981" : (note.color === "#ffffff" ? "#CBD5E1" : colorInfo.accent),
          opacity: note.status === "archived" ? 0.65 : 1,
        }}
      >
        {/* Status badge */}
        <div
          className="flex items-center justify-center px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider shrink-0"
          style={{ color: statusCfg.color, backgroundColor: statusCfg.bg }}
        >
          {statusCfg.label}
        </div>

        {InlineActions}

        {/* Title */}
        <h4 className="text-[15px] font-bold text-gray-900 truncate flex-1 min-w-0 leading-tight">
          {note.title}
        </h4>

        {/* Preview text */}
        <p className="hidden lg:block text-sm text-gray-500 truncate max-w-[260px]">{preview}</p>

        {/* Time */}
        <span className="text-xs text-gray-400 font-medium shrink-0 whitespace-nowrap">{timeLabel}</span>

        {/* Media counts */}
        <div className="flex items-center gap-1.5 shrink-0">
          {rich.images && rich.images.length > 0 && (
            <div className="flex items-center gap-0.5 text-[10px] font-semibold text-gray-400">
              <ImageIcon size={11} /> {rich.images.length}
            </div>
          )}
          {rich.links && rich.links.length > 0 && (
            <div className="flex items-center gap-0.5 text-[10px] font-semibold text-gray-400">
              <LinkIcon size={11} /> {rich.links.length}
            </div>
          )}
        </div>

        {/* Action menu */}
        <div ref={menuRef} className="relative shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
            className="opacity-100 md:opacity-0 md:group-hover:opacity-100 flex items-center justify-center size-7 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all cursor-pointer border-none bg-transparent"
          >
            <MoreVertical size={16} />
          </button>
          {MenuDropdown}
        </div>
      </motion.div>
    );
  }

  // ── GRID VIEW (default) ──────────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ boxShadow: "0 8px 24px -6px rgba(0,0,0,0.1)" }}
      onClick={() => onSelect(note)}
      className="group relative flex flex-col justify-between rounded-xl bg-white border cursor-pointer p-5 md:p-6 w-full transition-all duration-200 overflow-hidden shadow-sm hover:shadow-md min-h-[200px]"
      style={{
        borderTopColor: isSelected ? "#10B981" : (note.color === "#ffffff" ? "#e5e7eb" : colorInfo.accent + "40"),
        borderRightColor: isSelected ? "#10B981" : (note.color === "#ffffff" ? "#e5e7eb" : colorInfo.accent + "40"),
        borderBottomColor: isSelected ? "#10B981" : (note.color === "#ffffff" ? "#e5e7eb" : colorInfo.accent + "40"),
        borderLeftWidth: "4px",
        borderLeftColor: isSelected ? "#10B981" : (note.color === "#ffffff" ? "#CBD5E1" : colorInfo.accent),
        opacity: note.status === "archived" ? 0.65 : 1,
      }}
    >
      {/* Top: Status + Icons + Menu */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            {/* Status badge */}
            <div
              className="flex items-center justify-center px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider"
              style={{ color: statusCfg.color, backgroundColor: statusCfg.bg }}
            >
              <span className="inline-block size-1.5 rounded-full mr-1.5" style={{ backgroundColor: statusCfg.color }} />
              {statusCfg.label}
            </div>
            {InlineActions}
          </div>

          {/* Timestamp + menu */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-gray-400 font-medium whitespace-nowrap">{timeLabel}</span>
            <div ref={menuRef} className="relative">
              <button
                onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
                className="opacity-100 md:opacity-0 md:group-hover:opacity-100 flex items-center justify-center size-6 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all cursor-pointer border-none bg-transparent"
              >
                <MoreVertical size={14} />
              </button>
              {MenuDropdown}
            </div>
          </div>
        </div>

        {/* Title */}
        <h4 className="text-[17px] font-bold text-gray-900 leading-tight tracking-tight mb-2 line-clamp-2">{note.title}</h4>

        {/* Content preview */}
        {preview && (
          <p className="text-[14px] text-gray-500 leading-relaxed line-clamp-3">{preview}</p>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-5 pt-3.5 border-t border-gray-100">
        <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium">
          <Clock size={11} />
          {format(note.updatedAt, "MMM d, h:mm a")}
        </div>

        <div className="flex items-center gap-2">
          {rich.images && rich.images.length > 0 && (
            <div className="flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-md text-[10px] font-semibold text-gray-500">
              <ImageIcon size={10} /> {rich.images.length}
            </div>
          )}
          {rich.links && rich.links.length > 0 && (
            <div className="flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-md text-[10px] font-semibold text-gray-500">
              <LinkIcon size={10} /> {rich.links.length}
            </div>
          )}
          {note.color !== "#ffffff" && (
            <div className="size-3 rounded-full border border-black/5" style={{ backgroundColor: note.color }} title={colorInfo.label} />
          )}
        </div>
      </div>
    </motion.div>
  );
}
