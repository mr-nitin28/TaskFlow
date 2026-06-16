"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { FileText, Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Note, NoteStatus, RichNoteContent } from "@/types";
import { useIsMobile, useIsTablet } from "@/hooks/useMediaQuery";
import { useBackHandler } from "@/hooks/useBackHandler";
import { parseContent, stringifyContent } from "@/lib/noteHelpers";

import GuestBanner from "@/components/ui/GuestBanner";
import Loader from "@/components/ui/Loader";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";
import NoteStatsBar from "@/components/notes/NoteStatsBar";
import NoteToolbar, {
  type NoteViewMode,
  type NoteSortOption,
  type NoteFilterStatus,
} from "@/components/notes/NoteToolbar";
import NoteCard from "@/components/notes/NoteCard";
import NoteCreateForm from "@/components/notes/NoteCreateForm";
import NoteDetailPanel from "@/components/notes/NoteDetailPanel";

export default function NotesPage() {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const {
    notes, loading, createNote, updateNote, updateNoteOptimistic, deleteNote,
  } = useData();

  // ── UI state ─────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<NoteSortOption>("newest");
  const [filter, setFilter] = useState<NoteFilterStatus>("all");
  const [viewMode, setViewMode] = useState<NoteViewMode>("grid");
  const [selected, setSelected] = useState<Note | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const [saving, setSaving] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [editorInstance, setEditorInstance] = useState<unknown>(null);

  // ── Buffered auto-save system ────────────────────────
  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);
  const pendingUpdatesRef = useRef<{ content?: string; title?: string; color?: string } | null>(null);
  const editingNoteIdRef = useRef<string | null>(null);
  const originalContentRef = useRef<string>("");
  const flushRef = useRef<(() => Promise<void>) | undefined>(undefined);
  const cleanupRef = useRef<(() => void) | undefined>(undefined);

  const handleEditorReady = useCallback((editor: unknown) => setEditorInstance(editor), []);

  // ── Flush pending changes to backend ─────────────────
  const flushPendingChanges = async () => {
    const noteId = editingNoteIdRef.current;
    const pending = pendingUpdatesRef.current;
    if (!noteId || !pending || Object.keys(pending).length === 0) return;
    pendingUpdatesRef.current = null;

    if (pending.content) originalContentRef.current = pending.content;

    updateNoteOptimistic(noteId, pending);
    setSelected((prev) => (prev?.id === noteId ? { ...prev, ...pending, updatedAt: new Date() } : prev));

    setSaving(true);
    await updateNote(noteId, pending);
    setSaving(false);
  };
  useEffect(() => {
    flushRef.current = flushPendingChanges;
  });

  const cancelAndFlush = () => {
    if (autoSaveTimer.current) { clearTimeout(autoSaveTimer.current); autoSaveTimer.current = null; }
    flushRef.current?.();
  };

  useEffect(() => {
    cleanupRef.current = () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
      const noteId = editingNoteIdRef.current;
      const pending = pendingUpdatesRef.current;
      if (noteId && pending && Object.keys(pending).length > 0) {
        pendingUpdatesRef.current = null;
        updateNoteOptimistic(noteId, pending);
        updateNote(noteId, pending);
      }
    };
  });

  // ── CRUD Actions ─────────────────────────────────────
  const handleCreate = async (title: string, text: string, color: string, status: NoteStatus) => {
    setSaving(true);
    const rich: RichNoteContent = { text, images: [], links: [], order: notes.length };
    await createNote({ title, content: stringifyContent(rich), color, status });
    setShowNew(false);
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (editingNoteIdRef.current === id) {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
      autoSaveTimer.current = null;
      pendingUpdatesRef.current = null;
      editingNoteIdRef.current = null;
    }
    await deleteNote(id);
    if (selected?.id === id) { setSelected(null); setIsEditing(false); }
  };

  // ── Toggle pin ─────────────────────────────────────
  const handleTogglePin = async (id: string) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;
    const newVal = !note.isPinned;
    updateNoteOptimistic(id, { isPinned: newVal });
    setSelected((prev) => (prev?.id === id ? { ...prev, isPinned: newVal, updatedAt: new Date() } : prev));
    await updateNote(id, { isPinned: newVal });
  };

  // ── Toggle favorite ────────────────────────────────
  const handleToggleFavorite = async (id: string) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;
    const newVal = !note.isFavorite;
    updateNoteOptimistic(id, { isFavorite: newVal });
    setSelected((prev) => (prev?.id === id ? { ...prev, isFavorite: newVal, updatedAt: new Date() } : prev));
    await updateNote(id, { isFavorite: newVal });
  };

  // ── Change status ──────────────────────────────────
  const handleStatusChange = async (id: string, status: NoteStatus) => {
    updateNoteOptimistic(id, { status });
    setSelected((prev) => (prev?.id === id ? { ...prev, status, updatedAt: new Date() } : prev));
    await updateNote(id, { status });
  };

  // ── Auto-save handlers ──────────────────────────────
  const handleTextChange = useCallback((html: string) => {
    if (!editingNoteIdRef.current) return;
    if (!pendingUpdatesRef.current) pendingUpdatesRef.current = {};

    const baseContent = pendingUpdatesRef.current.content ?? originalContentRef.current;
    const rich = parseContent(baseContent);
    rich.text = html;
    pendingUpdatesRef.current.content = stringifyContent(rich);

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => flushRef.current?.(), 2000);
  }, []);

  const handleTitleChange = (title: string) => {
    if (!editingNoteIdRef.current) return;
    if (!pendingUpdatesRef.current) pendingUpdatesRef.current = {};
    pendingUpdatesRef.current.title = title;
    setSelected((prev) => (prev ? { ...prev, title } : prev));

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => flushRef.current?.(), 2000);
  };

  const handleColorChange = (color: string) => {
    const noteId = editingNoteIdRef.current;
    if (!noteId) return;
    if (!pendingUpdatesRef.current) pendingUpdatesRef.current = {};
    pendingUpdatesRef.current.color = color;
    setSelected((prev) => (prev ? { ...prev, color } : prev));
    updateNoteOptimistic(noteId, { color });

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => flushRef.current?.(), 2000);
  };

  // ── Browser back button interception ─────────────────
  useBackHandler(!!selected, () => {
    cancelAndFlush();
    setSelected(null);
    setIsExpanded(false);
  });

  // ── Effects ──────────────────────────────────────────
  useEffect(() => {
    if (isEditing && selected) {
      originalContentRef.current = selected.content;
      editingNoteIdRef.current = selected.id;
      pendingUpdatesRef.current = null;
    }
  }, [isEditing, selected?.id, selected]);

  useEffect(() => {
    return () => { cleanupRef.current?.(); };
  }, []);

  useEffect(() => {
    if (isMobile && selected) {
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [isMobile, selected]);

  // ── Derived data with proper filtering + sorting ─────
  const processedNotes = useMemo(() => {
    // 1. Search filter
    let result = notes.filter((n) => {
      const rich = parseContent(n.content);
      const q = search.toLowerCase();
      return n.title.toLowerCase().includes(q) || rich.text.toLowerCase().includes(q);
    });

    // 2. Status / category filter
    switch (filter) {
      case "active":
        result = result.filter((n) => n.status === "active");
        break;
      case "draft":
        result = result.filter((n) => n.status === "draft");
        break;
      case "archived":
        result = result.filter((n) => n.status === "archived");
        break;
      case "pinned":
        result = result.filter((n) => n.isPinned);
        break;
      case "favorites":
        result = result.filter((n) => n.isFavorite);
        break;
      // "all" shows everything
    }

    // 3. Sort
    result.sort((a, b) => {
      switch (sort) {
        case "oldest":
          return a.createdAt.getTime() - b.createdAt.getTime();
        case "recently-updated":
          return b.updatedAt.getTime() - a.updatedAt.getTime();
        case "title":
          return a.title.localeCompare(b.title);
        default: // newest
          return b.createdAt.getTime() - a.createdAt.getTime();
      }
    });

    // 4. Pinned notes always at top
    const pinned = result.filter((n) => n.isPinned);
    const unpinned = result.filter((n) => !n.isPinned);
    return [...pinned, ...unpinned];
  }, [notes, search, filter, sort]);

  // ── Empty state message varies by filter ─────────────
  const emptyMessage = useMemo(() => {
    if (search) return { title: "No matches", subtitle: "Try a different search term" };
    switch (filter) {
      case "active": return { title: "No active notes", subtitle: "Create a new note to get started" };
      case "draft": return { title: "No drafts", subtitle: "Drafts will appear here" };
      case "archived": return { title: "No archived notes", subtitle: "Archived notes will appear here" };
      case "pinned": return { title: "No pinned notes", subtitle: "Pin important notes to keep them at the top" };
      case "favorites": return { title: "No favorites", subtitle: "Star notes to add them to favorites" };
      default: return { title: "No notes found", subtitle: "Start capturing your ideas!" };
    }
  }, [search, filter]);

  // ── Render ───────────────────────────────────────────
  return (
    <div
      className="mx-auto w-full transition-[max-width] duration-400 ease-[cubic-bezier(0.4,0,0.2,1)] animate-[fadeInUp_0.5s_ease_both]"
      style={{ maxWidth: selected && !isMobile && !isExpanded ? 1400 : isExpanded ? "100%" : 1240 }}
    >
      {/* ── Stats Bar ───────────────────────────────── */}
      <NoteStatsBar notes={notes} filteredCount={processedNotes.length} />

      {/* ── New Note Button ─────────────────────────── */}
      <div className="flex justify-end mb-4">
        <Button
          variant="primary"
          icon={<Plus size={16} />}
          onClick={() => setShowNew(!showNew)}
          className="px-5 py-2.5 bg-gradient-to-r from-secondary-500 to-secondary-600 hover:from-secondary-600 hover:to-secondary-700 text-white shadow-sm font-semibold rounded-xl"
        >
          New Note
        </Button>
      </div>

      {/* Guest banner */}
      {!user && notes.length > 0 && <GuestBanner accentColor="#10B981" className="mb-5" />}

      {/* Create form */}
      <NoteCreateForm
        visible={showNew}
        saving={saving}
        onCreate={handleCreate}
        onCancel={() => setShowNew(false)}
      />

      {/* ── Toolbar ─────────────────────────────────── */}
      <NoteToolbar
        search={search}
        onSearchChange={setSearch}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        sort={sort}
        onSortChange={setSort}
        filter={filter}
        onFilterChange={setFilter}
      />

      {/* ── Content ─────────────────────────────────── */}
      {loading ? (
        <Loader color="#8B5CF6" />
      ) : (
        <div
          className="grid items-start gap-3.5 md:gap-5 transition-[grid-template-columns] duration-400 ease-[cubic-bezier(0.4,0,0.2,1)]"
          style={{ gridTemplateColumns: selected && !isMobile && !isTablet && !isExpanded ? "1fr 1fr" : "1fr" }}
        >
          {/* Notes grid/list */}
          <div className={`note-scroll-area ${isExpanded && selected ? "hidden" : ""} ${selected && !isMobile && !isTablet ? "sticky top-0 max-h-[660px] overflow-y-auto pr-2 pb-4" : ""}`}>
            {processedNotes.length === 0 ? (
              <EmptyState
                icon={<FileText size={28} className="text-primary-300" />}
                title={emptyMessage.title}
                subtitle={emptyMessage.subtitle}
              />
            ) : viewMode === "grid" ? (
              <div
                className={`grid gap-4 md:gap-5 items-start ${
                  selected && !isMobile && !isTablet
                    ? "grid-cols-1"
                    : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
                }`}
              >
                {processedNotes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    viewMode="grid"
                    isSelected={selected?.id === note.id}
                    onSelect={(n) => { cancelAndFlush(); setSelected(n); setIsEditing(false); }}
                    onDelete={handleDelete}
                    onTogglePin={handleTogglePin}
                    onToggleFavorite={handleToggleFavorite}
                    onStatusChange={handleStatusChange}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {processedNotes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    viewMode="list"
                    isSelected={selected?.id === note.id}
                    onSelect={(n) => { cancelAndFlush(); setSelected(n); setIsEditing(false); }}
                    onDelete={handleDelete}
                    onTogglePin={handleTogglePin}
                    onToggleFavorite={handleToggleFavorite}
                    onStatusChange={handleStatusChange}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Detail panel */}
          {selected && (
            <NoteDetailPanel
              note={selected}
              isEditing={isEditing}
              isExpanded={isExpanded}
              saving={saving}
              isMobile={isMobile}
              editorInstance={editorInstance}
              onEditorReady={handleEditorReady}
              onTitleChange={handleTitleChange}
              onTextChange={handleTextChange}
              onColorChange={handleColorChange}
              onToggleEdit={() => { if (isEditing) cancelAndFlush(); setIsEditing(!isEditing); }}
              onToggleExpand={() => setIsExpanded(!isExpanded)}
              onClose={() => { cancelAndFlush(); setSelected(null); setIsExpanded(false); }}
            />
          )}
        </div>
      )}
    </div>
  );
}
