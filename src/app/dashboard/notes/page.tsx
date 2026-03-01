"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Plus, Trash2, Search, FileText, X, Loader2, Clock, Edit3, Eye, Sparkles, Image as ImageIcon, Link as LinkIcon, ExternalLink } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { Note, RichNoteContent } from "@/types";
import { AnimatePresence, motion } from "framer-motion";
import TipTapEditor from "@/components/TipTapEditor";
import { format } from "date-fns";
import { useIsMobile, useIsTablet } from "@/hooks/useMediaQuery";

const GUEST_NOTES_KEY = "taskflow_guest_notes";
const COLORS = [
    { value: "#ffffff", label: "White", accent: "#e5e7ee" },
    { value: "#fef3c7", label: "Amber", accent: "#f59e0b" },
    { value: "#dbeafe", label: "Sky", accent: "#3b82f6" },
    { value: "#dcfce7", label: "Emerald", accent: "#10b981" },
    { value: "#fce7f3", label: "Rose", accent: "#ec4899" },
    { value: "#ede9fe", label: "Violet", accent: "#8b5cf6" },
    { value: "#ffedd5", label: "Orange", accent: "#f97316" },
];

const card = {
    background: "#ffffff",
    border: "1.5px solid #e5e7ee",
    borderRadius: 16,
    boxShadow: "0 1px 4px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)",
};

const inputStyle = {
    width: "100%", padding: "14px 16px", fontSize: 15, fontWeight: 500,
    border: "1.5px solid #e5e7ee", borderRadius: 12,
    background: "#ffffff", color: "#1e2330", outline: "none",
    fontFamily: "'Inter', system-ui, sans-serif", transition: "all 0.2s ease"
};

// Helper to parse content field safely
function parseContent(content: string): RichNoteContent {
    if (!content) return { text: "", images: [], links: [] };
    try {
        const parsed = JSON.parse(content);
        if (parsed && typeof parsed === "object" && ("text" in parsed || "images" in parsed || "links" in parsed)) {
            return { text: parsed.text || "", images: parsed.images || [], links: parsed.links || [], order: parsed.order || 0 };
        }
    } catch { /* old text format */ }
    return { text: content, images: [], links: [] };
}
function stringifyContent(rich: RichNoteContent): string { return JSON.stringify(rich); }

function getGuestNotes(): Note[] {
    if (typeof window === "undefined") return [];
    try { return JSON.parse(localStorage.getItem(GUEST_NOTES_KEY) || "[]"); } catch { return []; }
}
function saveGuestNotes(n: Note[]) { if (typeof window !== "undefined") localStorage.setItem(GUEST_NOTES_KEY, JSON.stringify(n)); }

export default function NotesPage() {
    const { user } = useAuth();
    const isMobile = useIsMobile();
    const isTablet = useIsTablet();
    const [notes, setNotes] = useState<Note[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [selected, setSelected] = useState<Note | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);

    // Create new note state
    const [showNew, setShowNew] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newText, setNewText] = useState("");
    const [newColor, setNewColor] = useState("#ffffff");

    const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);

    const fetchNotes = useCallback(async () => {
        if (user) {
            const { data } = await supabase.from("notes").select("*").eq("uid", user.id);
            if (data) {
                const formatted = data.map((d: any) => ({
                    id: d.id, uid: d.uid, title: d.title, content: d.content,
                    color: d.color || "#ffffff", createdAt: new Date(d.created_at), updatedAt: new Date(d.updated_at)
                })).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                setNotes(formatted);
            }
        } else {
            const guest = getGuestNotes();
            setNotes(guest.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
        }
        setLoading(false);
    }, [user]);

    useEffect(() => {
        fetchNotes();
        if (user) {
            const ch = supabase.channel("notes-rt").on("postgres_changes", { event: "*", schema: "public", table: "notes", filter: `uid=eq.${user.id}` }, () => fetchNotes()).subscribe();
            return () => { supabase.removeChannel(ch); };
        }
    }, [user, fetchNotes]);

    const handleCreate = async () => {
        if (!newTitle.trim()) return; setSaving(true);
        const rich: RichNoteContent = { text: newText, images: [], links: [], order: notes.length };
        const contentStr = stringifyContent(rich);
        if (user) {
            await supabase.from("notes").insert({ uid: user.id, title: newTitle.trim(), content: contentStr, color: newColor });
        } else {
            const n: Note = { id: crypto.randomUUID(), uid: "guest", title: newTitle.trim(), content: contentStr, color: newColor, createdAt: new Date(), updatedAt: new Date() };
            const u = [n, ...notes]; setNotes(u); saveGuestNotes(u);
        }
        setNewTitle(""); setNewText(""); setNewColor("#ffffff"); setShowNew(false); setSaving(false);
    };

    const handleDelete = async (id: string) => {
        if (user) { await supabase.from("notes").delete().eq("id", id); }
        else { const u = notes.filter((n) => n.id !== id); setNotes(u); saveGuestNotes(u); }
        if (selected?.id === id) {
            setSelected(null);
            setIsEditing(false);
        }
    };

    const handleUpdateNoteContent = (note: Note, updates: Partial<RichNoteContent>, updatedTitle?: string, updatedColor?: string) => {
        const rich = parseContent(note.content);
        const merged: RichNoteContent = { ...rich, ...updates };
        const contentStr = stringifyContent(merged);
        const finalTitle = updatedTitle !== undefined ? updatedTitle : note.title;
        const finalColor = updatedColor !== undefined ? updatedColor : note.color;

        const updated = notes.map((n) => n.id === note.id ? { ...n, title: finalTitle, color: finalColor, content: contentStr, updatedAt: new Date() } : n);
        setNotes(updated);
        setSelected((prev) => prev?.id === note.id ? { ...prev, title: finalTitle, color: finalColor, content: contentStr, updatedAt: new Date() } : prev);

        if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
        autoSaveTimer.current = setTimeout(async () => {
            setSaving(true);
            if (user) { await supabase.from("notes").update({ title: finalTitle, color: finalColor, content: contentStr, updated_at: new Date().toISOString() }).eq("id", note.id); }
            else { saveGuestNotes(updated); }
            setSaving(false);
        }, 800);
    };

    const filtered = notes.filter((n) => {
        const rich = parseContent(n.content);
        return n.title.toLowerCase().includes(search.toLowerCase()) || rich.text.toLowerCase().includes(search.toLowerCase());
    });

    const colorForNote = (colorCode: string) => COLORS.find(c => c.value === colorCode) || COLORS[0];

    // Prevent body scroll when mobile editor is open
    useEffect(() => {
        if (isMobile && selected) {
            document.body.style.overflow = "hidden";
            return () => { document.body.style.overflow = ""; };
        }
    }, [isMobile, selected]);

    return (
        <div style={{ maxWidth: (selected && !isMobile) ? 1400 : 900, margin: "0 auto", transition: "max-width 0.3s ease", width: "100%" }}>
            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                .note-preview-text img { display: none !important; }
                .note-preview-text p { margin: 0 !important; }
                .note-preview-text h1, .note-preview-text h2, .note-preview-text h3 { margin: 0 !important; font-size: inherit !important; }

                /* View mode: proper image rendering with alignment and sizing */
                .note-view-content img {
                    max-width: 100%;
                    height: auto;
                    border-radius: 12px;
                    display: block;
                    margin: 20px 0;
                    background: #f9fafb;
                    border: 1.5px solid #e5e7ee;
                    box-shadow: 0 4px 16px rgba(0,0,0,0.06);
                    object-fit: contain;
                    transition: transform 0.2s ease;
                }
                .note-view-content img:hover {
                    transform: scale(1.01);
                    box-shadow: 0 8px 24px rgba(0,0,0,0.1);
                }
                .note-view-content img[data-align="left"] { margin-left: 0; margin-right: auto; }
                .note-view-content img[data-align="center"] { margin-left: auto; margin-right: auto; }
                .note-view-content img[data-align="right"] { margin-left: auto; margin-right: 0; }
                .note-view-content a { color: #3b82f6; text-decoration: underline; cursor: pointer; }
                .note-view-content ul { list-style-type: disc; padding-left: 24px; margin: 8px 0; }
                .note-view-content ol { list-style-type: decimal; padding-left: 24px; margin: 8px 0; }
                .note-view-content code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 0.9em; }
                .note-view-content pre { background: #1e293b; color: #f8fafc; padding: 12px; border-radius: 8px; overflow-x: auto; }
                .note-view-content pre code { background: transparent; padding: 0; color: inherit; }
                .note-view-content blockquote { border-left: 4px solid #cbd5e1; padding-left: 16px; margin-left: 0; font-style: italic; color: #64748b; }
                .note-view-content h1 { font-size: 2.2em; font-weight: 800; margin-top: 32px; margin-bottom: 16px; color: #0f172a; letter-spacing: -0.02em; }
                .note-view-content h2 { font-size: 1.8em; font-weight: 700; margin-top: 28px; margin-bottom: 14px; color: #1e293b; letter-spacing: -0.01em; }
                .note-view-content p { margin-bottom: 18px; margin-top: 0; line-height: 1.85; color: #334155; font-size: 1.05em; }
            `}</style>

            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: isMobile ? "stretch" : "center", marginBottom: isMobile ? 20 : 32, flexDirection: isMobile ? "column" : "row", gap: isMobile ? 14 : 0 }}>
                <div>
                    <div style={{ display: "flex", alignItems: "center", gap: isMobile ? 10 : 12, marginBottom: 8 }}>
                        <div style={{
                            width: isMobile ? 34 : 42, height: isMobile ? 34 : 42, borderRadius: isMobile ? 10 : 14,
                            background: "linear-gradient(135deg, #a855f7 0%, #6366f1 100%)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            boxShadow: "0 4px 14px rgba(168,85,247,0.35)"
                        }}>
                            <FileText size={isMobile ? 16 : 20} color="#fff" />
                        </div>
                        <h1 style={{ fontSize: isMobile ? 22 : 32, fontWeight: 900, color: "#1e2330", letterSpacing: "-0.03em", lineHeight: 1 }}>Notes</h1>
                    </div>
                    <p style={{ fontSize: isMobile ? 12 : 14, color: "#8b919e", paddingLeft: isMobile ? 44 : 54 }}>{notes.length} notes • {filtered.length} visible</p>
                </div>
                <button onClick={() => setShowNew(!showNew)} style={{
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    gap: 10, padding: isMobile ? "10px 0" : "14px 28px",
                    borderRadius: 14, border: "none", cursor: "pointer", fontWeight: 700,
                    fontSize: isMobile ? 13 : 15, width: isMobile ? "100%" : "auto",
                    background: "linear-gradient(135deg, #a855f7 0%, #6366f1 100%)", color: "#fff",
                    boxShadow: "0 6px 20px rgba(168,85,247,0.35)", fontFamily: "'Inter', sans-serif",
                    transition: "all 0.2s ease"
                }}>
                    <Plus size={19} /> New Note
                </button>
            </div>

            {/* Guest Banner */}
            {!user && notes.length > 0 && (
                <div style={{ ...card, padding: "16px 22px", marginBottom: 24, borderLeft: "4px solid #a855f7", display: "flex", alignItems: "center", gap: 12 }}>
                    <Sparkles size={18} color="#a855f7" />
                    <span style={{ fontSize: 14, color: "#6b7280", fontWeight: 500 }}>
                        Temporary session. <a href="/signup" style={{ color: "#a855f7", fontWeight: 700, textDecoration: "none" }}>Sign up</a> for cloud sync and permanent storage.
                    </span>
                </div>
            )}

            {/* Create Form */}
            <AnimatePresence>
                {showNew && (
                    <motion.div initial={{ opacity: 0, y: -20, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, y: -20, height: 0 }} style={{ overflow: "hidden", marginBottom: 28 }}>
                        <div style={{ ...card, padding: 32, background: "#ffffff" }}>
                            <h3 style={{ fontSize: 20, fontWeight: 800, color: "#1e2330", marginBottom: 24, display: "flex", alignItems: "center", gap: 10 }}>
                                <Sparkles size={22} color="#a855f7" /> Create New Note
                            </h3>
                            <div style={{ display: "grid", gap: 20 }}>
                                <div>
                                    <label style={{ fontSize: 12, fontWeight: 700, color: "#8b919e", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 10, display: "block" }}>Title</label>
                                    <input style={{ ...inputStyle, fontSize: 18, fontWeight: 700, padding: "16px 18px" }} placeholder="Give your note a title..." value={newTitle} onChange={(e) => setNewTitle(e.target.value)} autoFocus />
                                </div>
                                <div>
                                    <label style={{ fontSize: 12, fontWeight: 700, color: "#8b919e", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 10, display: "block" }}>Content</label>
                                    <TipTapEditor
                                        content={newText}
                                        onChange={setNewText}
                                        placeholder="Start writing something brilliant..."
                                    />
                                </div>
                                <div>
                                    <label style={{ fontSize: 12, fontWeight: 700, color: "#8b919e", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 10, display: "block" }}>Color Theme</label>
                                    <div style={{ display: "flex", gap: 12 }}>
                                        {COLORS.map((c) => (
                                            <button key={c.value} onClick={() => setNewColor(c.value)} title={c.label} style={{
                                                width: 44, height: 44, borderRadius: 12, border: newColor === c.value ? "3px solid #4f6ef7" : "2px solid #e5e7ee",
                                                background: c.value === "#ffffff" ? "linear-gradient(135deg, #ffffff, #f9fafb)" : c.value, cursor: "pointer", transition: "all 0.2s ease",
                                                boxShadow: newColor === c.value ? "0 0 0 4px rgba(79,110,247,0.15)" : "0 2px 4px rgba(0,0,0,0.05)",
                                                transform: newColor === c.value ? "scale(1.1)" : "scale(1)",
                                            }} />
                                        ))}
                                    </div>
                                </div>
                                <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 8, paddingTop: 12, borderTop: "1px solid #f3f4f6" }}>
                                    <button onClick={() => setShowNew(false)} style={{ padding: "12px 24px", borderRadius: 12, border: "2px solid #e5e7ee", background: "transparent", cursor: "pointer", fontWeight: 600, fontSize: 14, color: "#5a6170", fontFamily: "'Inter', sans-serif" }}>Cancel</button>
                                    <button onClick={handleCreate} disabled={saving || !newTitle.trim()} style={{
                                        padding: "12px 32px", borderRadius: 12, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 14,
                                        background: "linear-gradient(135deg, #a855f7, #9333ea)", color: "#fff",
                                        boxShadow: "0 4px 14px rgba(168,85,247,0.3)", opacity: saving || !newTitle.trim() ? 0.6 : 1, transition: "all 0.2s ease", fontFamily: "'Inter', sans-serif"
                                    }}>
                                        {saving ? "Creating..." : "Create Note"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Content Area */}
            {loading ? (
                <div style={{ display: "flex", justifyContent: "center", alignItems: "center", padding: 100 }}>
                    <Loader2 size={40} color="#a855f7" style={{ animation: "spin 1s linear infinite" }} />
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: (selected && !isMobile && !isTablet) ? "380px 1fr" : "1fr", gap: isMobile ? 14 : 28, alignItems: "start" }}>

                    {/* Notes List Column */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                        {/* Search */}
                        <div style={{ position: "relative" }}>
                            <Search size={17} style={{ position: "absolute", left: 18, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                            <input style={{ ...inputStyle, paddingLeft: 48, borderRadius: 14, boxShadow: "0 2px 10px rgba(0,0,0,0.04)" }} placeholder="Search notes..." value={search} onChange={(e) => setSearch(e.target.value)} />
                        </div>

                        {filtered.length === 0 ? (
                            <div style={{ ...card, padding: "80px 24px", textAlign: "center", background: "#fff" }}>
                                <div style={{ width: 72, height: 72, borderRadius: 20, margin: "0 auto 20px", background: "linear-gradient(135deg, #f3f4f6, #e5e7eb)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    <FileText size={32} color="#9ca3af" />
                                </div>
                                <h3 style={{ fontSize: 18, fontWeight: 700, color: "#1e2330", marginBottom: 8 }}>No notes found</h3>
                                <p style={{ fontSize: 14, color: "#8b919e", lineHeight: 1.6 }}>Start capturing your ideas!</p>
                            </div>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                {filtered.map((note) => {
                                    const rich = parseContent(note.content);
                                    const isSelected = selected?.id === note.id;
                                    const colorInfo = colorForNote(note.color);
                                    return (
                                        <motion.div key={note.id}
                                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                                            whileHover={{ scale: 1.02, boxShadow: "0 8px 30px rgba(0,0,0,0.1)" }}
                                            style={{
                                                background: isSelected ? "rgba(245, 243, 255, 0.5)" : "#ffffff",
                                                borderTop: `1.5px solid ${isSelected ? "#c4b5fd" : "#e5e7ee"}`,
                                                borderRight: `1.5px solid ${isSelected ? "#c4b5fd" : "#e5e7ee"}`,
                                                borderBottom: `1.5px solid ${isSelected ? "#c4b5fd" : "#e5e7ee"}`,
                                                borderLeft: `5px solid ${note.color === "#ffffff" ? "#cbd5e1" : colorInfo.accent}`,
                                                borderRadius: 16,
                                                boxShadow: "0 1px 4px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)",
                                                padding: 0, cursor: "pointer", position: "relative", overflow: "hidden",
                                                transition: "all 0.2s ease"
                                            }}
                                            onClick={() => { setSelected(note); setIsEditing(false); }}
                                        >
                                            <div style={{ padding: "18px 20px" }}>
                                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
                                                    <h3 style={{ fontWeight: 800, fontSize: 17, color: "#1e2330", lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{note.title}</h3>
                                                    <button onClick={(e) => { e.stopPropagation(); handleDelete(note.id); }} style={{ background: "rgba(239, 68, 68, 0.1)", border: "none", cursor: "pointer", color: "#ef4444", padding: 7, borderRadius: 8, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}>
                                                        <Trash2 size={15} />
                                                    </button>
                                                </div>

                                                {rich.text && (
                                                    <div
                                                        className="note-preview-text"
                                                        style={{
                                                            fontSize: 14, color: "#5a6170", lineHeight: 1.65,
                                                            overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical"
                                                        }}
                                                        dangerouslySetInnerHTML={{ __html: rich.text }}
                                                    />
                                                )}

                                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12, paddingTop: 12, borderTop: "1px solid #f3f4f6" }}>
                                                    <div style={{ fontSize: 11, color: "#9ca3af", display: "flex", alignItems: "center", gap: 5 }}>
                                                        <Clock size={11} />
                                                        {format(note.updatedAt, "MMM d, h:mm a")}
                                                    </div>
                                                    <div style={{ display: "flex", gap: 6 }}>
                                                        {rich.images && rich.images.length > 0 && (
                                                            <div style={{ display: "flex", alignItems: "center", gap: 3, background: "#f3f4f6", padding: "3px 7px", borderRadius: 6, fontSize: 10, fontWeight: 600, color: "#6b7280" }}>
                                                                <ImageIcon size={10} /> {rich.images.length}
                                                            </div>
                                                        )}
                                                        {rich.links && rich.links.length > 0 && (
                                                            <div style={{ display: "flex", alignItems: "center", gap: 3, background: "#f3f4f6", padding: "3px 7px", borderRadius: 6, fontSize: 10, fontWeight: 600, color: "#6b7280" }}>
                                                                <LinkIcon size={10} /> {rich.links.length}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Note Detail / Editor Column */}
                    {selected && (
                        <motion.div
                            initial={{ opacity: 0, x: isMobile ? 0 : 20, y: isMobile ? 20 : 0 }}
                            animate={{ opacity: 1, x: 0, y: 0 }}
                            style={isMobile ? {
                                position: "fixed", inset: 0, zIndex: 100,
                                background: "rgba(0,0,0,0.4)", display: "flex",
                                flexDirection: "column",
                            } : { position: "sticky", top: 20 }}
                            onClick={isMobile ? () => { setSelected(null); setIsEditing(false); } : undefined}
                        >
                            <div
                                style={{
                                    ...card, padding: 0, overflow: "hidden", background: selected.color,
                                    minHeight: isMobile ? "auto" : 600,
                                    ...(isMobile ? {
                                        flex: 1, borderRadius: 0, display: "flex",
                                        flexDirection: "column" as const,
                                    } : {}),
                                }}
                                onClick={isMobile ? (e: React.MouseEvent) => e.stopPropagation() : undefined}
                            >
                                {/* Header */}
                                <div style={{ padding: isMobile ? "16px" : "24px 28px", background: "rgba(255, 255, 255, 0.95)", backdropFilter: "blur(10px)", borderBottom: "1px solid rgba(229, 231, 238, 0.6)" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                            {isEditing ? <Edit3 size={20} color="#a855f7" /> : <Eye size={20} color="#6b7280" />}
                                            <span style={{ fontSize: 13, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                                                {isEditing ? "Editing" : "Reading"}
                                            </span>
                                        </div>
                                        <div style={{ display: "flex", gap: 8 }}>
                                            {saving && <span style={{ fontSize: 12, color: "#a855f7", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> Saving...</span>}
                                            <button onClick={() => setIsEditing(!isEditing)} style={{
                                                padding: "8px 16px", borderRadius: 10, border: "1.5px solid #e5e7ee",
                                                background: isEditing ? "linear-gradient(135deg, #a855f7, #9333ea)" : "#ffffff",
                                                cursor: "pointer", fontWeight: 600, fontSize: 13,
                                                color: isEditing ? "#fff" : "#5a6170",
                                                display: "flex", alignItems: "center", gap: 6, fontFamily: "'Inter', sans-serif", transition: "all 0.2s"
                                            }}>
                                                {isEditing ? <><Eye size={14} /> View</> : <><Edit3 size={14} /> Edit</>}
                                            </button>
                                            <button onClick={() => setSelected(null)} style={{ padding: "8px 12px", borderRadius: 10, border: "1.5px solid #e5e7ee", background: "#ffffff", cursor: "pointer", color: "#5a6170" }}>
                                                <X size={16} />
                                            </button>
                                        </div>
                                    </div>

                                    {isEditing ? (
                                        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                                            <input
                                                style={{ ...inputStyle, fontSize: 24, fontWeight: 900, padding: "12px 16px", background: "rgba(255,255,255,0.9)" }}
                                                value={selected.title}
                                                onChange={(e) => handleUpdateNoteContent(selected, {}, e.target.value)}
                                            />
                                            <div>
                                                <label style={{ fontSize: 11, fontWeight: 700, color: "#8b919e", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, display: "block" }}>Background Color</label>
                                                <div style={{ display: "flex", gap: 10 }}>
                                                    {COLORS.map((c) => (
                                                        <button key={c.value} onClick={() => handleUpdateNoteContent(selected, {}, undefined, c.value)} title={c.label} style={{
                                                            width: 38, height: 38, borderRadius: 10, border: selected.color === c.value ? "3px solid #4f6ef7" : "2px solid rgba(229,231,238,0.8)",
                                                            background: c.value === "#ffffff" ? "linear-gradient(135deg, #ffffff, #f9fafb)" : c.value, cursor: "pointer", transition: "all 0.2s ease",
                                                            boxShadow: selected.color === c.value ? "0 0 0 4px rgba(79,110,247,0.15)" : "0 2px 4px rgba(0,0,0,0.05)",
                                                            transform: selected.color === c.value ? "scale(1.1)" : "scale(1)",
                                                        }} />
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <h2 style={{ fontSize: 28, fontWeight: 900, color: "#1e2330", lineHeight: 1.3 }}>{selected.title}</h2>
                                    )}
                                </div>

                                {/* Content */}
                                <div style={{ padding: isMobile ? "16px" : "32px 28px", maxHeight: isMobile ? "auto" : "calc(100vh - 300px)", overflowY: "auto", flex: isMobile ? 1 : undefined }}>
                                    {isEditing ? (
                                        <TipTapEditor
                                            content={parseContent(selected.content).text}
                                            onChange={(html) => handleUpdateNoteContent(selected, { text: html })}
                                            placeholder="Write your thoughts..."
                                        />
                                    ) : (
                                        <div>
                                            {parseContent(selected.content).text ? (
                                                <div
                                                    className="note-view-content"
                                                    style={{
                                                        fontSize: 16, color: "#1e2330", lineHeight: 1.85,
                                                        padding: "24px 28px", background: "rgba(255, 255, 255, 0.75)",
                                                        borderRadius: 14, border: "1px solid rgba(229, 231, 238, 0.5)",
                                                        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.03)",
                                                        marginBottom: 20
                                                    }}
                                                    dangerouslySetInnerHTML={{ __html: parseContent(selected.content).text }}
                                                />
                                            ) : (
                                                <div style={{ textAlign: "center", padding: "60px 20px", color: "#9ca3af" }}>
                                                    <FileText size={48} color="#d1d5db" style={{ margin: "0 auto 16px" }} />
                                                    <p style={{ fontSize: 15, fontWeight: 600 }}>No content yet</p>
                                                    <p style={{ fontSize: 13, marginTop: 6 }}>Click Edit to start writing</p>
                                                </div>
                                            )}

                                            {/* Images Section */}
                                            {parseContent(selected.content).images && parseContent(selected.content).images!.length > 0 && (
                                                <div style={{ marginTop: 40, marginBottom: 24 }}>
                                                    <h3 style={{ fontSize: 13, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 20, display: "flex", alignItems: "center", gap: 8 }}>
                                                        <ImageIcon size={15} /> Attached Images ({parseContent(selected.content).images!.length})
                                                    </h3>
                                                    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                                                        {parseContent(selected.content).images!.map((img, i) => (
                                                            <div key={i} style={{ 
                                                                position: "relative", 
                                                                borderRadius: 12, 
                                                                overflow: "hidden", 
                                                                background: "#f9fafb", 
                                                                border: "1.5px solid #e5e7ee", 
                                                                boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
                                                                width: "100%",
                                                                maxWidth: "600px",
                                                                aspectRatio: "16 / 9"
                                                            }}>
                                                                <img 
                                                                    src={img} 
                                                                    alt={`Image ${i + 1}`} 
                                                                    style={{ 
                                                                        width: "100%", 
                                                                        height: "100%",
                                                                        objectFit: "contain", 
                                                                        display: "block"
                                                                    }} 
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Links Section */}
                                            {parseContent(selected.content).links && parseContent(selected.content).links!.length > 0 && (
                                                <div style={{ marginTop: 40, marginBottom: 24 }}>
                                                    <h3 style={{ fontSize: 13, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 20, display: "flex", alignItems: "center", gap: 8 }}>
                                                        <LinkIcon size={15} /> Saved Links ({parseContent(selected.content).links!.length})
                                                    </h3>
                                                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                                        {parseContent(selected.content).links!.map((link, i) => (
                                                            <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" style={{
                                                                display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
                                                                padding: "14px 18px", background: "#ffffff", border: "1.5px solid #e5e7ee",
                                                                borderRadius: 12, textDecoration: "none", transition: "all 0.2s",
                                                                boxShadow: "0 2px 6px rgba(0,0,0,0.04)"
                                                            }}>
                                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                                    <div style={{ fontWeight: 700, fontSize: 14, color: "#1e2330", marginBottom: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{link.title}</div>
                                                                    <div style={{ fontSize: 12, color: "#8b919e", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{link.url}</div>
                                                                </div>
                                                                <ExternalLink size={16} color="#a855f7" style={{ flexShrink: 0 }} />
                                                            </a>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Footer */}
                                <div style={{ padding: isMobile ? "12px 16px" : "16px 28px", background: "rgba(255, 255, 255, 0.95)", backdropFilter: "blur(10px)", borderTop: "1px solid rgba(229, 231, 238, 0.6)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                                    <div style={{ fontSize: 12, color: "#9ca3af", display: "flex", alignItems: "center", gap: 6 }}>
                                        <Clock size={12} />
                                        Last updated: {format(selected.updatedAt, "MMM d, yyyy 'at' h:mm a")}
                                    </div>
                                    <div style={{ fontSize: 12, color: "#9ca3af" }}>
                                        Created: {format(selected.createdAt, "MMM d, yyyy")}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </div>
            )}
        </div>
    );
}
