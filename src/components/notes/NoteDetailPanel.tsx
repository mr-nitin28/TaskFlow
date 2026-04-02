"use client";

import { Edit3, Eye, X, Loader2, Maximize2, Minimize2, Clock, Plus, Minus, FileText, Image as ImageIcon, Link as LinkIcon, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Note } from "@/types";
import { NOTE_COLORS } from "@/lib/constants";
import { parseContent } from "@/lib/noteHelpers";
import TipTapEditor, { MenuBar } from "@/components/editor/TipTapEditor";

interface NoteDetailPanelProps {
  note: Note;
  isEditing: boolean;
  isExpanded: boolean;
  zoomLevel: number;
  saving: boolean;
  isMobile: boolean;
  editorInstance: any;
  onEditorReady: (editor: any) => void;
  onTitleChange: (title: string) => void;
  onTextChange: (html: string) => void;
  onColorChange: (color: string) => void;
  onToggleEdit: () => void;
  onToggleExpand: () => void;
  onZoomChange: (zoom: number) => void;
  onClose: () => void;
}

export default function NoteDetailPanel({
  note, isEditing, isExpanded, zoomLevel, saving, isMobile,
  editorInstance, onEditorReady,
  onTitleChange, onTextChange, onColorChange,
  onToggleEdit, onToggleExpand, onZoomChange, onClose,
}: NoteDetailPanelProps) {
  const rich = parseContent(note.content);

  // Outer wrapper — mobile overlay or desktop sticky/fullscreen
  const outerClass = isMobile
    ? "fixed inset-0 z-[100] flex flex-col bg-black/40"
    : isExpanded
      ? "fixed inset-0 z-[100] flex flex-col bg-gradient-to-b from-primary-100 to-primary-200"
      : "";

  return (
    <motion.div
      initial={{ opacity: 0, x: isMobile ? 0 : 20, y: isMobile ? 20 : 0 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      className={outerClass}
      onClick={isMobile ? onClose : undefined}
    >
      <div
        className={`
          rounded-2xl border border-border-default bg-surface overflow-hidden flex flex-col
          shadow-[0_1px_4px_rgba(0,0,0,0.04),0_4px_16px_rgba(0,0,0,0.06)]
          ${isMobile ? "flex-1 rounded-b-none" : isExpanded ? "flex-1 rounded-none border-none shadow-none bg-transparent" : "sticky top-0 h-screen"}
        `}
        style={{ background: isExpanded ? "transparent" : note.color }}
        onClick={isMobile ? (e: React.MouseEvent) => e.stopPropagation() : undefined}
      >
        {/* ══════ Header ══════ */}
        <div className={`shrink-0 border-b border-border-default/60 ${isExpanded ? "bg-surface shadow-sm" : "bg-surface/95 backdrop-blur-lg"} ${isMobile ? "px-4 py-3" : isExpanded ? "px-7 py-2.5" : "px-7 py-4"}`}>
          {/* Top row: mode badge + actions */}
          <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-2.5">
              {/* Color swatch in expanded */}
              {isExpanded && (
                <div className="size-6 rounded-md shrink-0 border border-black/5" style={{ background: note.color === "#ffffff" ? "linear-gradient(135deg, #f3f4f6, #e5e7eb)" : note.color }} />
              )}
              {/* Mode badge */}
              <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md ${isEditing ? "bg-purple-500/8" : "bg-primary-500/5"}`}>
                {isEditing ? <Edit3 size={13} className="text-purple-600" /> : <Eye size={13} className="text-text-muted" />}
                <span className={`text-[11px] font-bold uppercase tracking-wider ${isEditing ? "text-purple-600" : "text-text-muted"}`}>
                  {isEditing ? "Editing" : "Reading"}
                </span>
              </div>
              {/* Title in expanded mode */}
              {isExpanded && (
                <span className="text-sm font-bold text-text-primary ml-1 max-w-[350px] truncate">{note.title}</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {saving && (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-purple-600 bg-purple-500/5 px-2.5 py-1 rounded-md">
                  <Loader2 size={11} className="animate-spin" /> Saving
                </span>
              )}
              {/* Edit/View toggle */}
              <button
                onClick={onToggleEdit}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                  isEditing
                    ? "bg-gradient-to-r from-purple-500 to-purple-600 text-white border-purple-500 shadow-sm"
                    : "bg-surface text-text-secondary border-border-default hover:border-primary-300"
                }`}
              >
                {isEditing ? <><Eye size={13} /> View</> : <><Edit3 size={13} /> Edit</>}
              </button>
              {/* Expand toggle (desktop) */}
              {!isMobile && (
                <button
                  onClick={onToggleExpand}
                  className={`flex items-center justify-center p-1.5 rounded-lg border cursor-pointer transition-all ${
                    isExpanded
                      ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white border-blue-500 shadow-sm"
                      : "bg-surface text-text-secondary border-border-default hover:border-primary-300"
                  }`}
                >
                  {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                </button>
              )}
              {/* Close */}
              <button onClick={onClose} className="flex items-center justify-center p-1.5 rounded-lg border border-border-default bg-surface cursor-pointer text-text-muted hover:text-text-primary transition-colors">
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Edit controls: color picker + formatting toolbar */}
          {isEditing && (
            isExpanded ? (
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="flex gap-1.5 items-center shrink-0 py-0.5">
                  {NOTE_COLORS.map((c) => (
                    <button
                      key={c.value} onClick={() => onColorChange(c.value)} title={c.label}
                      className={`size-5 rounded-[5px] shrink-0 cursor-pointer transition-all ${note.color === c.value ? "ring-2 ring-accent-500 ring-offset-1 scale-120" : "ring-1 ring-border-default/70"}`}
                      style={{ background: c.value === "#ffffff" ? "linear-gradient(135deg, #fff, #f5f5f5)" : c.value }}
                    />
                  ))}
                </div>
                <div className="h-[18px] w-px bg-border-default shrink-0" />
                <div className="flex-1 min-w-0 rounded-md border border-border-default overflow-hidden bg-surface-raised">
                  <MenuBar editor={editorInstance} />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-3 md:gap-4 flex-wrap">
                  <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider shrink-0">Color</label>
                  <div className="flex gap-2 flex-wrap">
                    {NOTE_COLORS.map((c) => (
                      <button
                        key={c.value} onClick={() => onColorChange(c.value)} title={c.label}
                        className={`size-7 md:size-8 rounded-lg shrink-0 cursor-pointer transition-all ${note.color === c.value ? "ring-2 ring-brand-accent ring-offset-2 scale-110" : "ring-1 ring-border-default/80"}`}
                        style={{ background: c.value === "#ffffff" ? "linear-gradient(135deg, #fff, #f9fafb)" : c.value }}
                      />
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-border-default overflow-hidden">
                  <MenuBar editor={editorInstance} />
                </div>
              </div>
            )
          )}
        </div>

        {/* ══════ Content — scrollable A4 paper area ══════ */}
        <div
          className={`note-scroll-area flex-1 overflow-y-auto overflow-x-hidden min-h-0 flex flex-col items-center ${
            isExpanded ? "px-6 py-7 pb-15" : isMobile ? "px-3.5 py-3.5 pb-8" : "px-4 py-3 pb-6"
          }`}
        >
          {/* A4 paper */}
          <div
            className={`w-full ${isExpanded ? "" : "max-w-[850px]"} ${isExpanded ? "rounded-sm" : "rounded-2xl md:rounded-2xl"} border shadow-sm`}
            style={{
              maxWidth: isExpanded ? Math.round(816 * (zoomLevel / 100)) : 850,
              minHeight: isExpanded ? "calc(100vh - 140px)" : "calc(100dvh - 120px)",
              background: note.color === "#ffffff" ? "#ffffff" : note.color,
              borderColor: isExpanded ? "rgba(0,0,0,0.06)" : "var(--color-border-default)",
            }}
          >
            {isEditing ? (
              <>
                {/* Title input */}
                <div className={isExpanded ? "px-8 md:px-16 pt-6 md:pt-12" : "px-4 md:px-12 pt-5 md:pt-10"}>
                  <input
                    className="w-full bg-transparent border-none border-b-2 border-b-primary-100 rounded-none text-center text-xl md:text-3xl font-medium text-text-primary tracking-tight leading-tight outline-none pb-3 md:pb-5 mb-1 md:mb-2 focus:border-b-purple-500 transition-colors"
                    style={{ fontSize: isExpanded ? Math.max(16, Math.round(28 * (zoomLevel / 100))) : undefined }}
                    value={note.title}
                    onChange={(e) => onTitleChange(e.target.value)}
                    placeholder="Untitled"
                  />
                </div>
                <TipTapEditor
                  content={rich.text}
                  onChange={onTextChange}
                  placeholder="Write your thoughts..."
                  hideToolbar
                  onEditorReady={onEditorReady}
                  backgroundColor={note.color}
                  noteId={note.id}
                />
              </>
            ) : (
              <div className={isExpanded ? "px-8 md:px-16 py-6 md:py-12" : "px-4 md:px-12 py-5 md:py-10"}>
                {/* View mode title */}
                <h1
                  className="text-center font-medium text-text-primary tracking-tight leading-tight pb-3 md:pb-5 mb-4 md:mb-7 border-b-2 border-primary-100 break-words"
                  style={{ fontSize: isExpanded ? Math.max(18, Math.round(32 * (zoomLevel / 100))) : undefined }}
                >
                  {note.title}
                </h1>
                {/* View mode content */}
                {rich.text ? (
                  <div
                    className="note-view-content text-text-primary leading-relaxed break-words"
                    style={{ fontSize: isExpanded ? Math.max(10, Math.round(16 * (zoomLevel / 100))) : undefined }}
                    dangerouslySetInnerHTML={{ __html: rich.text }}
                  />
                ) : (
                  <div className="flex flex-col items-center py-12 md:py-20 text-text-muted">
                    <FileText size={48} className="text-primary-200 mb-5" />
                    <p className="text-base font-bold text-text-secondary">No content yet</p>
                    <p className="text-sm mt-2 text-text-muted">Click Edit to start writing.</p>
                  </div>
                )}

                {/* Images section */}
                {rich.images && rich.images.length > 0 && (
                  <div className="mt-10">
                    <h3 className="flex items-center gap-2 text-xs font-bold text-text-muted uppercase tracking-wider mb-4">
                      <ImageIcon size={14} /> Attached Images ({rich.images.length})
                    </h3>
                    <div className="flex flex-col gap-4">
                      {rich.images.map((img, i) => (
                        <div key={i} className="rounded-xl overflow-hidden bg-surface-raised border border-border-default shadow-sm max-w-[600px] aspect-video">
                          <img src={img} alt={`Image ${i + 1}`} className="w-full h-full object-contain block" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Links section */}
                {rich.links && rich.links.length > 0 && (
                  <div className="mt-10">
                    <h3 className="flex items-center gap-2 text-xs font-bold text-text-muted uppercase tracking-wider mb-4">
                      <LinkIcon size={14} /> Saved Links ({rich.links.length})
                    </h3>
                    <div className="flex flex-col gap-2.5">
                      {rich.links.map((link, i) => (
                        <a key={i} href={link.url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center justify-between gap-3 px-4 py-3 bg-surface border border-border-default rounded-xl no-underline transition-all hover:shadow-md hover:-translate-y-0.5"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-text-primary truncate">{link.title}</div>
                            <div className="text-xs text-text-muted truncate">{link.url}</div>
                          </div>
                          <ExternalLink size={15} className="text-purple-500 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ══════ Footer ══════ */}
        <div className={`shrink-0 flex items-center justify-between flex-wrap gap-2.5 text-[11px] text-text-muted border-t border-border-default/60 ${isExpanded ? "bg-surface shadow-[0_-1px_3px_rgba(0,0,0,0.02)] px-7 py-2" : "bg-surface/95 backdrop-blur-lg px-4 md:px-7 py-2.5 md:py-3"}`}>
          <div className="flex items-center gap-1.5">
            <Clock size={11} className="text-primary-300" />
            {format(note.updatedAt, "MMM d, yyyy 'at' h:mm a")}
          </div>

          {/* Zoom controls (expanded only) */}
          {isExpanded && (
            <div className="flex items-center gap-1 bg-surface-raised rounded-lg px-1.5 py-0.5 border border-border-default">
              <button onClick={() => onZoomChange(Math.max(50, zoomLevel - 10))} disabled={zoomLevel <= 50} className="p-1 rounded border-none bg-transparent cursor-pointer text-text-muted disabled:text-primary-200 disabled:cursor-not-allowed flex items-center"><Minus size={13} /></button>
              <input type="range" min={50} max={200} step={5} value={zoomLevel} onChange={(e) => onZoomChange(Number(e.target.value))} className="w-[90px] h-[3px] cursor-pointer mx-0.5" style={{ accentColor: "var(--color-brand-accent)" }} />
              <button onClick={() => onZoomChange(Math.min(200, zoomLevel + 10))} disabled={zoomLevel >= 200} className="p-1 rounded border-none bg-transparent cursor-pointer text-text-muted disabled:text-primary-200 disabled:cursor-not-allowed flex items-center"><Plus size={13} /></button>
              <div className="w-px h-3.5 bg-border-default mx-0.5 shrink-0" />
              <button onClick={() => onZoomChange(100)} className={`text-[10px] font-bold px-1.5 py-0.5 rounded border-none cursor-pointer min-w-[36px] text-center ${zoomLevel !== 100 ? "bg-accent-100 text-accent-700" : "bg-transparent text-text-muted"}`}>{zoomLevel}%</button>
            </div>
          )}

          <div>Created {format(note.createdAt, "MMM d, yyyy")}</div>
        </div>
      </div>
    </motion.div>
  );
}
