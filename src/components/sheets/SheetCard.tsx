"use client";

import {
  Trash2, Clock, MoreVertical, TableProperties, RowsIcon, ColumnsIcon,
  Pin, Star, Archive, RotateCcw, FileEdit,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
import { useState, useRef, useEffect, useCallback } from "react";
import { Sheet, NoteStatus } from "@/types";
import { NOTE_COLORS, NOTE_STATUS_CONFIG } from "@/lib/constants";
import type { SheetViewMode } from "./SheetToolbar";

interface SheetCardProps {
  sheet: Sheet;
  isSelected: boolean;
  viewMode: SheetViewMode;
  onSelect: (sheet: Sheet) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onStatusChange: (id: string, status: NoteStatus) => void;
}

export default function SheetCard({
  sheet, isSelected, viewMode, onSelect, onDelete,
  onTogglePin, onToggleFavorite, onStatusChange,
}: SheetCardProps) {
  const colorInfo = NOTE_COLORS.find((c) => c.value === sheet.color) ?? NOTE_COLORS[0];
  const statusCfg = NOTE_STATUS_CONFIG[sheet.status] || NOTE_STATUS_CONFIG.active;
  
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

  const timeLabel = formatDistanceToNow(sheet.updatedAt, { addSuffix: true });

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
      icon: Pin, label: sheet.isPinned ? "Unpin" : "Pin",
      color: sheet.isPinned ? "text-pink-600" : "text-gray-600",
      hoverBg: sheet.isPinned ? "hover:bg-pink-50" : "hover:bg-gray-50",
      action: () => onTogglePin(sheet.id),
    },
    {
      icon: Star, label: sheet.isFavorite ? "Unfavorite" : "Favorite",
      color: sheet.isFavorite ? "text-amber-600" : "text-gray-600",
      hoverBg: sheet.isFavorite ? "hover:bg-amber-50" : "hover:bg-gray-50",
      action: () => onToggleFavorite(sheet.id),
    },
    ...(sheet.status !== "archived"
      ? [{
          icon: Archive, label: "Archive",
          color: "text-gray-600", hoverBg: "hover:bg-gray-50",
          action: () => onStatusChange(sheet.id, "archived"),
        }]
      : [{
          icon: RotateCcw, label: "Restore",
          color: "text-emerald-600", hoverBg: "hover:bg-emerald-50",
          action: () => onStatusChange(sheet.id, "active"),
        }]),
    ...(sheet.status !== "draft"
      ? [{
          icon: FileEdit, label: "Mark as Draft",
          color: "text-amber-600", hoverBg: "hover:bg-amber-50",
          action: () => onStatusChange(sheet.id, "draft"),
        }]
      : [{
          icon: RotateCcw, label: "Mark Active",
          color: "text-emerald-600", hoverBg: "hover:bg-emerald-50",
          action: () => onStatusChange(sheet.id, "active"),
        }]),
    {
      icon: Trash2, label: "Delete",
      color: "text-red-600", hoverBg: "hover:bg-red-50",
      action: () => onDelete(sheet.id),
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
      {sheet.isPinned && (
        <div className="flex items-center justify-center size-5">
          <Pin size={12} className="text-pink-500 fill-pink-500" />
        </div>
      )}
      {sheet.isFavorite && (
        <div className="flex items-center justify-center size-5">
          <Star size={12} className="text-amber-500 fill-amber-500" />
        </div>
      )}
    </div>
  );

  const rowCount = sheet.data.length;
  // Account for "id" column in counting Data Columns
  const colCount = sheet.columns.filter(c => c.key !== 'id').length;

  // ── LIST VIEW ────────────────────────────────────────
  if (viewMode === "list") {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -1, boxShadow: "0 6px 20px -4px rgba(0,0,0,0.07)" }}
        onClick={() => onSelect(sheet)}
        className="group relative flex items-center gap-3 md:gap-5 rounded-xl bg-white border cursor-pointer px-5 py-3.5 w-full transition-all duration-200 overflow-hidden shadow-sm hover:shadow-md"
        style={{
          borderColor: isSelected ? "#ec4899" : "#e5e7eb",
          borderLeftWidth: "4px",
          borderLeftColor: isSelected ? "#ec4899" : (sheet.color === "#ffffff" ? "#CBD5E1" : colorInfo.accent),
          opacity: sheet.status === "archived" ? 0.65 : 1,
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
        <h4 className="text-[15px] font-bold text-gray-900 truncate flex-1 min-w-0 leading-tight flex items-center gap-2">
          <TableProperties size={15} className="text-gray-400 shrink-0 hidden md:block" /> {sheet.title}
        </h4>

        {/* Time */}
        <span className="text-xs text-gray-400 font-medium shrink-0 whitespace-nowrap hidden sm:block">{timeLabel}</span>

        {/* Metadata */}
        <div className="flex items-center gap-3 shrink-0 mr-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-400">
            <RowsIcon size={12} /> {rowCount}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-400">
            <ColumnsIcon size={12} /> {colCount}
          </div>
        </div>

        {/* Action menu */}
        <div ref={menuRef} className="relative shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
            className="md:opacity-0 group-hover:opacity-100 flex items-center justify-center size-7 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all cursor-pointer border-none bg-transparent"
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
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -3, boxShadow: "0 12px 30px -6px rgba(0,0,0,0.08)" }}
      onClick={() => onSelect(sheet)}
      className="group relative flex flex-col justify-between rounded-xl bg-white border cursor-pointer p-5 md:p-6 w-full transition-all duration-200 overflow-hidden shadow-sm hover:shadow-md min-h-[200px]"
      style={{
        borderColor: isSelected ? "#ec4899" : (sheet.color === "#ffffff" ? "#e5e7eb" : colorInfo.accent + "40"),
        borderLeftWidth: "4px",
        borderLeftColor: isSelected ? "#ec4899" : (sheet.color === "#ffffff" ? "#CBD5E1" : colorInfo.accent),
        opacity: sheet.status === "archived" ? 0.65 : 1,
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
            <span className="text-[11px] text-gray-400 font-medium whitespace-nowrap hidden sm:block">{timeLabel}</span>
            <div ref={menuRef} className="relative">
              <button
                onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
                className="md:opacity-0 group-hover:opacity-100 flex items-center justify-center size-6 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all cursor-pointer border-none bg-transparent"
              >
                <MoreVertical size={14} />
              </button>
              {MenuDropdown}
            </div>
          </div>
        </div>

        {/* Title */}
        <h4 className="text-[17px] font-bold text-gray-900 leading-tight tracking-tight mt-1 mb-3 line-clamp-2">
          {sheet.title}
        </h4>

        {/* Quick Preview of the structure */}
        <div className="flex gap-2">
            {sheet.columns.filter(c => c.key !== 'id').slice(0, 3).map((col, idx) => (
                <div key={idx} className="bg-gray-50 border border-gray-100 text-[10px] text-gray-500 font-medium px-2 py-1 rounded-md max-w-[80px] truncate" title={col.name}>
                    {col.name}
                </div>
            ))}
            {colCount > 3 && (
                <div className="text-[10px] text-gray-400 font-medium py-1">+{colCount - 3} more</div>
            )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-5 pt-3.5 border-t border-gray-100">
        <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium tracking-tight">
          <Clock size={11} />
          {format(sheet.updatedAt, "MMM d, h:mm a")}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-md text-[10px] font-semibold text-gray-500">
            <RowsIcon size={10} /> {rowCount} rows
          </div>
          {sheet.color !== "#ffffff" && (
            <div className="size-3 rounded-full border border-black/5" style={{ backgroundColor: sheet.color }} title={colorInfo.label} />
          )}
        </div>
      </div>
    </motion.div>
  );
}
