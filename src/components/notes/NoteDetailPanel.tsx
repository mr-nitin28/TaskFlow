"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import { Edit3, Eye, X, Loader2, Maximize2, Minimize2, Clock, FileText, Image as ImageIcon, Link as LinkIcon, ExternalLink } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { Note } from "@/types";
import { NOTE_COLORS } from "@/lib/constants";
import { parseContent } from "@/lib/noteHelpers";
import TipTapEditor, { MenuBar } from "@/components/editor/TipTapEditor";

interface NoteDetailPanelProps {
  note: Note;
  isEditing: boolean;
  isExpanded: boolean;
  saving: boolean;
  isMobile: boolean;
  editorInstance: ReturnType<typeof Object>;
  onEditorReady: (editor: ReturnType<typeof Object>) => void;
  onTitleChange: (title: string) => void;
  onTextChange: (html: string) => void;
  onColorChange: (color: string) => void;
  onToggleEdit: () => void;
  onToggleExpand: () => void;
  onClose: () => void;
}

export default function NoteDetailPanel({
  note, isEditing, isExpanded, saving, isMobile,
  editorInstance, onEditorReady,
  onTitleChange, onTextChange, onColorChange,
  onToggleEdit, onToggleExpand, onClose,
}: NoteDetailPanelProps) {
  const rich = parseContent(note.content);

  // ═══════════════════════════════════════════════════════
  //  Shared content renderer — used by both fullscreen
  //  and side-panel to avoid duplication.
  // ═══════════════════════════════════════════════════════
  const renderContent = (variant: "fullscreen" | "panel") => {
    const isFullscreen = variant === "fullscreen";
    const paddingX = isFullscreen
      ? "px-8 md:px-16 lg:px-24"
      : isMobile
        ? "px-5"
        : "px-6 md:px-10";
    const paddingY = isFullscreen ? "py-8 md:py-12" : isMobile ? "py-5" : "py-6 md:py-8";

    if (isEditing) {
      return (
        <>
          <div className={`${paddingX} pt-6 ${isFullscreen ? "md:pt-10" : "md:pt-6"}`}>
            <input
              className="w-full bg-transparent border-none border-b-2 border-b-slate-200 rounded-none text-center text-xl md:text-2xl lg:text-3xl font-semibold text-slate-800 tracking-tight leading-tight outline-none pb-4 mb-2 focus:border-b-secondary-500 transition-colors placeholder:text-slate-300"
              value={note.title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Untitled"
            />
          </div>
          <TipTapEditor
            content={rich.text}
            onChange={onTextChange}
            placeholder="Write your thoughts…"
            hideToolbar
            onEditorReady={onEditorReady}
            backgroundColor={note.color}
            noteId={note.id}
          />
        </>
      );
    }

    return (
      <div className={`${paddingX} ${paddingY}`}>
        <h1 className="text-center font-semibold text-slate-800 tracking-tight leading-snug pb-4 mb-6 border-b-2 border-slate-200/60 wrap-break-word text-xl md:text-2xl lg:text-3xl">
          {note.title}
        </h1>
        {rich.text ? (
          <div
            className="prose prose-slate max-w-none note-view-content text-slate-700 leading-relaxed wrap-break-word"
            dangerouslySetInnerHTML={{ __html: rich.text }}
          />
        ) : (
          <div className="flex flex-col items-center py-16 text-slate-400">
            <FileText size={48} className="text-slate-200 mb-5" />
            <p className="text-base font-semibold text-slate-500">No content yet</p>
            <p className="text-sm mt-2 text-slate-400">Click Edit to start writing.</p>
          </div>
        )}

        {/* Attached images */}
        {rich.images && rich.images.length > 0 && (
          <div className="mt-10">
            <h3 className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
              <ImageIcon size={14} /> Attached Images ({rich.images.length})
            </h3>
            <div className="flex flex-col gap-4">
              {rich.images.map((img: string, i: number) => (
                <div key={i} className="relative rounded-xl overflow-hidden bg-slate-50 border border-slate-200 shadow-sm max-w-150 aspect-video">
                  <Image src={img} alt={`Image ${i + 1}`} fill unoptimized className="object-contain" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Saved links */}
        {rich.links && rich.links.length > 0 && (
          <div className="mt-10">
            <h3 className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
              <LinkIcon size={14} /> Saved Links ({rich.links.length})
            </h3>
            <div className="flex flex-col gap-2.5">
              {rich.links.map((link: { url: string; title: string }, i: number) => (
                <a key={i} href={link.url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-4 py-3 bg-white border border-slate-200 rounded-xl no-underline transition-all hover:shadow-md hover:-translate-y-0.5"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-800 truncate">{link.title}</div>
                    <div className="text-xs text-slate-400 truncate">{link.url}</div>
                  </div>
                  <ExternalLink size={15} className="text-secondary-500 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ═══════════════════════════════════════════════════════
  //  FULLSCREEN overlay (portal, covers sidebar + all)
  // ═══════════════════════════════════════════════════════
  if (isExpanded && !isMobile) {
    const fullscreenContent = (
      <AnimatePresence>
        <motion.div
          key="expanded-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="fixed inset-0 z-200 flex flex-col"
          style={{ background: note.color === "#ffffff" ? "#ffffff" : note.color }}
        >
          {/* ═══ Header ═══ */}
          <header className="shrink-0 flex items-center justify-between gap-3 px-6 py-2.5 bg-white/80 backdrop-blur-xl border-b border-slate-200/70 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            {/* Left: swatch + badge + title */}
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="size-7 rounded-lg shrink-0 border border-black/6 shadow-sm"
                style={{ background: note.color === "#ffffff" ? "linear-gradient(135deg, #f3f4f6, #e5e7eb)" : note.color }}
              />
              <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${
                isEditing ? "bg-secondary-50 border border-secondary-200/60" : "bg-slate-50 border border-slate-200/60"
              }`}>
                {isEditing ? <Edit3 size={12} className="text-secondary-600" /> : <Eye size={12} className="text-slate-400" />}
                <span className={`text-[10px] font-bold uppercase tracking-[0.08em] ${
                  isEditing ? "text-secondary-600" : "text-slate-400"
                }`}>
                  {isEditing ? "Editing" : "Reading"}
                </span>
              </div>
              <span className="text-sm font-semibold text-slate-800 truncate max-w-100">{note.title}</span>
              {saving && (
                <span className="flex items-center gap-1 text-[10px] font-semibold text-secondary-600 bg-secondary-50 px-2 py-0.5 rounded-md border border-secondary-200/50">
                  <Loader2 size={10} className="animate-spin" /> Saving…
                </span>
              )}
            </div>

            {/* Right: actions */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={onToggleEdit}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                  isEditing
                    ? "bg-linear-to-r from-secondary-500 to-secondary-600 text-white border-secondary-400 shadow-[0_2px_8px_rgba(16,185,129,0.3)]"
                    : "bg-white text-slate-600 border-slate-200 hover:border-secondary-300 hover:text-secondary-600 shadow-sm"
                }`}
              >
                {isEditing ? <><Eye size={13} /> View</> : <><Edit3 size={13} /> Edit</>}
              </button>
              <button
                onClick={onToggleExpand}
                className="flex items-center justify-center size-8 rounded-lg bg-linear-to-r from-blue-500 to-blue-600 text-white border border-blue-400 cursor-pointer shadow-[0_2px_8px_rgba(59,130,246,0.3)] transition-transform hover:scale-105"
                title="Exit fullscreen"
              >
                <Minimize2 size={14} />
              </button>
              <button
                onClick={onClose}
                className="flex items-center justify-center size-8 rounded-lg bg-white border border-slate-200 cursor-pointer text-slate-400 hover:text-slate-700 hover:border-slate-300 shadow-sm transition-all"
                title="Close"
              >
                <X size={14} />
              </button>
            </div>
          </header>

          {/* ═══ Editing toolbar (color + formatting) ═══ */}
          {isEditing && (
            <div className="shrink-0 flex items-center gap-3 px-6 py-2 bg-white/60 backdrop-blur-md border-b border-slate-200/50">
              <div className="flex gap-1.5 items-center shrink-0">
                {NOTE_COLORS.map((c) => (
                  <button
                    key={c.value}
                    onClick={() => onColorChange(c.value)}
                    title={c.label}
                    className={`size-5.5 rounded-md shrink-0 cursor-pointer transition-all ${
                      note.color === c.value
                        ? "ring-2 ring-secondary-500 ring-offset-1 scale-110"
                        : "ring-1 ring-slate-200 hover:ring-slate-300"
                    }`}
                    style={{ background: c.value === "#ffffff" ? "linear-gradient(135deg, #fff, #f5f5f5)" : c.value }}
                  />
                ))}
              </div>
              <div className="h-5 w-px bg-slate-200 shrink-0" />
              <div className="flex-1 min-w-0 rounded-lg border border-slate-200/80 overflow-hidden bg-white/80">
                <MenuBar editor={editorInstance} />
              </div>
            </div>
          )}

          {/* ═══ Content – fluid, auto-sizing, scrollable ═══ */}
          <div className="note-scroll-area flex-1 overflow-y-auto overflow-x-hidden min-h-0 flex justify-center px-4 py-6 pb-8">
            <div className="w-full max-w-195">
              {renderContent("fullscreen")}
            </div>
          </div>

          {/* ═══ Footer – clean metadata only ═══ */}
          <footer className="shrink-0 flex items-center justify-between px-6 py-2 bg-white/80 backdrop-blur-xl border-t border-slate-200/70 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5">
              <Clock size={11} className="text-slate-300" />
              <span>{format(note.updatedAt, "MMM d, yyyy 'at' h:mm a")}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span>Created {format(note.createdAt, "MMM d, yyyy")}</span>
            </div>
          </footer>
        </motion.div>
      </AnimatePresence>
    );

    return typeof document !== "undefined"
      ? createPortal(fullscreenContent, document.body)
      : fullscreenContent;
  }

  // ═══════════════════════════════════════════════════════
  //  Mobile overlay or desktop SIDE-PANEL
  // ═══════════════════════════════════════════════════════
  const outerClass = isMobile
    ? "fixed inset-0 z-100 flex flex-col bg-black/40"
    : "";

  return (
    <motion.div
      initial={{ opacity: 0, x: isMobile ? 0 : 20, y: isMobile ? 20 : 0 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={outerClass}
      onClick={isMobile ? onClose : undefined}
    >
      <div
        className={`
          rounded-2xl border border-border-default bg-surface overflow-hidden flex flex-col
          shadow-[0_1px_4px_rgba(0,0,0,0.04),0_4px_16px_rgba(0,0,0,0.06)]
          ${isMobile ? "flex-1 rounded-b-none" : "sticky top-0 h-dvh"}
        `}
        style={{ background: note.color }}
        onClick={isMobile ? (e: React.MouseEvent) => e.stopPropagation() : undefined}
      >
        {/* ═══ Header (side-panel) ═══ */}
        <div className={`shrink-0 border-b border-border-default/60 bg-surface/95 backdrop-blur-lg ${isMobile ? "px-4 py-3" : "px-5 py-3"}`}>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              {/* Mode badge */}
              <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${
                isEditing ? "bg-secondary-50 border border-secondary-200/60" : "bg-slate-50 border border-slate-200/60"
              }`}>
                {isEditing ? <Edit3 size={12} className="text-secondary-600" /> : <Eye size={12} className="text-slate-400" />}
                <span className={`text-[10px] font-bold uppercase tracking-[0.08em] ${
                  isEditing ? "text-secondary-600" : "text-slate-400"
                }`}>
                  {isEditing ? "Editing" : "Reading"}
                </span>
              </div>
              <span className="text-sm font-semibold text-text-primary truncate max-w-50">{note.title}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {saving && (
                <span className="flex items-center gap-1 text-[10px] font-semibold text-secondary-600 bg-secondary-50 px-2 py-0.5 rounded-md border border-secondary-200/50">
                  <Loader2 size={10} className="animate-spin" /> Saving
                </span>
              )}
              <button
                onClick={onToggleEdit}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                  isEditing
                    ? "bg-linear-to-r from-secondary-500 to-secondary-600 text-white border-secondary-400 shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:border-secondary-300 hover:text-secondary-600 shadow-sm"
                }`}
              >
                {isEditing ? <><Eye size={13} /> View</> : <><Edit3 size={13} /> Edit</>}
              </button>
              {!isMobile && (
                <button
                  onClick={onToggleExpand}
                  className="flex items-center justify-center size-8 rounded-lg bg-white border border-slate-200 cursor-pointer text-slate-500 hover:border-secondary-300 hover:text-secondary-600 shadow-sm transition-all"
                  title="Fullscreen"
                >
                  <Maximize2 size={14} />
                </button>
              )}
              <button
                onClick={onClose}
                className="flex items-center justify-center size-8 rounded-lg bg-white border border-slate-200 cursor-pointer text-slate-400 hover:text-slate-700 hover:border-slate-300 shadow-sm transition-all"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Editing controls: color picker + toolbar */}
          {isEditing && (
            <div className="mt-2.5 flex flex-col gap-2">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Color</span>
                <div className="flex gap-1.5 flex-wrap">
                  {NOTE_COLORS.map((c) => (
                    <button
                      key={c.value}
                      onClick={() => onColorChange(c.value)}
                      title={c.label}
                      className={`size-6 md:size-7 rounded-lg shrink-0 cursor-pointer transition-all ${
                        note.color === c.value
                          ? "ring-2 ring-secondary-500 ring-offset-2 scale-110"
                          : "ring-1 ring-slate-200/80 hover:ring-slate-300"
                      }`}
                      style={{ background: c.value === "#ffffff" ? "linear-gradient(135deg, #fff, #f9fafb)" : c.value }}
                    />
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <MenuBar editor={editorInstance} />
              </div>
            </div>
          )}
        </div>

        {/* ═══ Content – fluid, auto-sizing, scrollable ═══ */}
        <div
          className={`note-scroll-area flex-1 overflow-y-auto overflow-x-hidden min-h-0 ${
            isMobile ? "px-0 py-0" : "px-0 py-0"
          }`}
          style={{
            background: note.color === "#ffffff" ? "#ffffff" : note.color,
          }}
        >
          {renderContent("panel")}
        </div>

        {/* ═══ Footer (side-panel) ═══ */}
        <div className={`shrink-0 flex items-center justify-between gap-2 text-[11px] text-slate-400 border-t border-slate-200/60 bg-surface/95 backdrop-blur-lg ${isMobile ? "px-4 py-2.5" : "px-5 py-2.5"}`}>
          <div className="flex items-center gap-1.5">
            <Clock size={11} className="text-slate-300" />
            <span>{format(note.updatedAt, "MMM d, yyyy 'at' h:mm a")}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span>Created {format(note.createdAt, "MMM d, yyyy")}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
