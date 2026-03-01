"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Plus, Trash2, Search, FileText, Save, X, Loader2, Palette, Image as ImageIcon, Link as LinkIcon, GripVertical, ExternalLink, CheckSquare } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { Note, RichNoteContent } from "@/types";
import { Reorder, AnimatePresence, motion } from "framer-motion";
import TipTapEditor from "@/components/TipTapEditor";

const GUEST_NOTES_KEY = "taskflow_guest_notes";
const COLORS = [
    { value: "#ffffff", label: "White" }, { value: "#fef3c7", label: "Yellow" },
    { value: "#dbeafe", label: "Blue" }, { value: "#dcfce7", label: "Green" },
    { value: "#fce7f3", label: "Pink" }, { value: "#ede9fe", label: "Purple" },
    { value: "#ffedd5", label: "Orange" },
];

const card = {
    background: "rgba(255, 255, 255, 0.8)",
    borderWidth: "1.5px",
    borderStyle: "solid",
    borderTopColor: "rgba(229, 231, 238, 0.5)",
    borderRightColor: "rgba(229, 231, 238, 0.5)",
    borderBottomColor: "rgba(229, 231, 238, 0.5)",
    borderLeftColor: "rgba(229, 231, 238, 0.5)",
    backdropFilter: "blur(12px)", borderRadius: 16,
    boxShadow: "0 4px 24px rgba(0,0,0,0.03), inset 0 1px 0 rgba(255,255,255,1)",
};

const inputStyle = {
    width: "100%", padding: "12px 14px", fontSize: 14, fontWeight: 500,
    border: "1.5px solid rgba(229, 231, 238, 0.8)", borderRadius: 12,
    background: "rgba(255, 255, 255, 0.9)", color: "#1e2330", outline: "none",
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

    // Link/Image inputs for selected note
    const [showImgInput, setShowImgInput] = useState(false);
    const [imgUrl, setImgUrl] = useState("");
    const [showLinkInput, setShowLinkInput] = useState(false);
    const [linkTitle, setLinkTitle] = useState("");
    const [linkUrl, setLinkUrl] = useState("");

    const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);

    const fetchNotes = useCallback(async () => {
        if (user) {
            const { data } = await supabase.from("notes").select("*").eq("uid", user.id);
            if (data) {
                // Ensure proper sorting by parsed order, fallback to createdAt
                const formatted = data.map((d: any) => ({
                    id: d.id, uid: d.uid, title: d.title, content: d.content,
                    color: d.color || "#ffffff", createdAt: new Date(d.created_at), updatedAt: new Date(d.updated_at)
                })).sort((a, b) => {
                    const oA = parseContent(a.content).order || 0;
                    const oB = parseContent(b.content).order || 0;
                    if (oA !== oB) return oA - oB;
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                });
                setNotes(formatted);
            }
        } else {
            const guest = getGuestNotes();
            setNotes(guest.sort((a, b) => (parseContent(a.content).order || 0) - (parseContent(b.content).order || 0)));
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

    const handleUpdateNoteContent = (note: Note, updates: Partial<RichNoteContent>, updatedTitle?: string) => {
        const rich = parseContent(note.content);
        const merged: RichNoteContent = { ...rich, ...updates };
        const contentStr = stringifyContent(merged);
        const finalTitle = updatedTitle !== undefined ? updatedTitle : note.title;

        const updated = notes.map((n) => n.id === note.id ? { ...n, title: finalTitle, content: contentStr, updatedAt: new Date() } : n);
        setNotes(updated);
        setSelected((prev) => prev?.id === note.id ? { ...prev, title: finalTitle, content: contentStr, updatedAt: new Date() } : prev);

        if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
        autoSaveTimer.current = setTimeout(async () => {
            setSaving(true);
            if (user) { await supabase.from("notes").update({ title: finalTitle, content: contentStr, updated_at: new Date().toISOString() }).eq("id", note.id); }
            else { saveGuestNotes(updated); }
            setSaving(false);
        }, 800);
    };

    const handleReorder = async (newOrder: Note[]) => {
        // Update local state and rich content order
        const reordered = newOrder.map((n, idx) => {
            const rich = parseContent(n.content);
            return { ...n, content: stringifyContent({ ...rich, order: idx }) };
        });
        setNotes(reordered);

        // Save to backend seamlessly
        setSaving(true);
        if (user) {
            await Promise.all(reordered.map(n => supabase.from("notes").update({ content: n.content }).eq("id", n.id)));
        } else {
            saveGuestNotes(reordered);
        }
        setSaving(false);
    };

    const addImage = () => {
        if (!imgUrl.trim() || !selected) return;
        const rich = parseContent(selected.content);
        handleUpdateNoteContent(selected, { images: [...(rich.images || []), imgUrl.trim()] });
        setImgUrl(""); setShowImgInput(false);
    };

    const addLink = () => {
        if (!linkUrl.trim() || !selected) return;
        const rich = parseContent(selected.content);
        handleUpdateNoteContent(selected, { links: [...(rich.links || []), { title: linkTitle.trim() || linkUrl, url: linkUrl.trim() }] });
        setLinkUrl(""); setLinkTitle(""); setShowLinkInput(false);
    };

    const removeImage = (idx: number) => {
        if (!selected) return;
        const rich = parseContent(selected.content);
        const newImgs = [...(rich.images || [])]; newImgs.splice(idx, 1);
        handleUpdateNoteContent(selected, { images: newImgs });
    };

    const removeLink = (idx: number) => {
        if (!selected) return;
        const rich = parseContent(selected.content);
        const newLinks = [...(rich.links || [])]; newLinks.splice(idx, 1);
        handleUpdateNoteContent(selected, { links: newLinks });
    };

    const filtered = notes.filter((n) => {
        const rich = parseContent(n.content);
        return n.title.toLowerCase().includes(search.toLowerCase()) || rich.text.toLowerCase().includes(search.toLowerCase());
    });

    return (
        <div style={{ maxWidth: selected ? 1100 : 700, margin: "0 auto", transition: "max-width 0.3s ease" }}>
            <style>{`.note-preview-text img { display: none !important; }`}</style>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                <div>
                    <h1 style={{ fontSize: 28, fontWeight: 800, color: "#1e2330", letterSpacing: "-0.02em" }}>Notes & Ideas</h1>
                    <p style={{ fontSize: 13, color: "#8b919e", marginTop: 6 }}>{notes.length} notes stored</p>
                </div>
                <button onClick={() => setShowNew(!showNew)} style={{
                    display: "inline-flex", alignItems: "center", gap: 10, padding: "12px 24px",
                    borderRadius: 14, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 14,
                    background: "linear-gradient(135deg, #a855f7 0%, #6366f1 100%)", color: "#fff",
                    boxShadow: "0 6px 20px rgba(168,85,247,0.35)", fontFamily: "'Inter', sans-serif",
                    transition: "transform 0.2s ease"
                }} onMouseOver={e => e.currentTarget.style.transform = "translateY(-2px)"} onMouseOut={e => e.currentTarget.style.transform = "translateY(0)"}>
                    <Plus size={18} /> Create Note
                </button>
            </div>

            {/* Guest Banner */}
            {!user && notes.length > 0 && (
                <div style={{ ...card, padding: "14px 20px", marginBottom: 24, borderLeftWidth: "4px", borderLeftStyle: "solid", borderLeftColor: "#a855f7", display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{ fontSize: 13, color: "#6b7280", fontWeight: 500 }}>
                        <span style={{ fontSize: 16 }}>💡</span> Temporary session. <a href="/signup" style={{ color: "#a855f7", fontWeight: 700, textDecoration: "none" }}>Sign up</a> to unlock cloud syncing and permanent storage.
                    </span>
                </div>
            )}

            {/* Create Form */}
            <AnimatePresence>
                {showNew && (
                    <motion.div initial={{ opacity: 0, y: -20, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, y: -20, height: 0 }} style={{ overflow: "hidden", marginBottom: 24 }}>
                        <div style={{ ...card, padding: 28, background: "#ffffff" }}>
                            <h3 style={{ fontSize: 18, fontWeight: 800, color: "#1e2330", marginBottom: 20 }}>Write a new note</h3>
                            <div style={{ display: "grid", gap: 18 }}>
                                <div>
                                    <input style={{ ...inputStyle, fontSize: 16, fontWeight: 700, padding: "14px 18px" }} placeholder="Title of your note" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} autoFocus />
                                </div>
                                <div>
                                    <TipTapEditor
                                        content={newText}
                                        onChange={setNewText}
                                        placeholder="Start writing something brilliant..."
                                    />
                                </div>
                                <div>
                                    <label style={{ fontSize: 12, fontWeight: 700, color: "#8b919e", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 10, display: "block" }}>Card Color</label>
                                    <div style={{ display: "flex", gap: 10 }}>
                                        {COLORS.map((c) => (
                                            <button key={c.value} onClick={() => setNewColor(c.value)} title={c.label} style={{
                                                width: 38, height: 38, borderRadius: 12, border: newColor === c.value ? "2.5px solid #4f6ef7" : "2px solid rgba(229,231,238,0.8)",
                                                background: c.value, cursor: "pointer", transition: "all 0.2s ease",
                                                boxShadow: newColor === c.value ? "0 0 0 4px rgba(79,110,247,0.15)" : "none",
                                            }} />
                                        ))}
                                    </div>
                                </div>
                                <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 8 }}>
                                    <button onClick={() => setShowNew(false)} style={{ padding: "12px 20px", borderRadius: 12, border: "2px solid rgba(229,231,238,0.8)", background: "transparent", cursor: "pointer", fontWeight: 700, fontSize: 14, color: "#5a6170" }}>Cancel</button>
                                    <button onClick={handleCreate} disabled={saving || !newTitle.trim()} style={{
                                        padding: "12px 28px", borderRadius: 12, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 14,
                                        background: "linear-gradient(135deg, #a855f7, #9333ea)", color: "#fff",
                                        boxShadow: "0 4px 14px rgba(168,85,247,0.3)", opacity: saving || !newTitle.trim() ? 0.6 : 1, transition: "all 0.2s ease"
                                    }}>
                                        {saving ? "Saving..." : "Save Note"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Content Area */}
            {loading ? (
                <div style={{ display: "flex", justifyContent: "center", padding: 80 }}>
                    <Loader2 size={34} color="#a855f7" style={{ animation: "spin 1s linear infinite" }} />
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: selected ? "360px 1fr" : "1fr", gap: 24, alignItems: "start" }}>

                    {/* Notes List Column */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        {/* Search overlay for list */}
                        <div style={{ position: "relative", zIndex: 10 }}>
                            <Search size={16} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                            <input style={{ ...inputStyle, paddingLeft: 42, paddingRight: 16, borderRadius: 14, border: "none", boxShadow: "0 2px 10px rgba(0,0,0,0.04)" }} placeholder="Filter notes..." value={search} onChange={(e) => setSearch(e.target.value)} />
                        </div>

                        {filtered.length === 0 ? (
                            <div style={{ ...card, padding: "64px 24px", textAlign: "center", background: "#fff" }}>
                                <div style={{ width: 64, height: 64, borderRadius: 20, margin: "0 auto 20px", background: "linear-gradient(135deg, #f3f4f6, #e5e7eb)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    <FileText size={28} color="#9ca3af" />
                                </div>
                                <h3 style={{ fontSize: 18, fontWeight: 700, color: "#1e2330", marginBottom: 6 }}>No notes found</h3>
                                <p style={{ fontSize: 14, color: "#8b919e" }}>Start writing your ideas down!</p>
                            </div>
                        ) : (
                            <Reorder.Group axis="y" values={filtered} onReorder={handleReorder} style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 14 }}>
                                <AnimatePresence>
                                    {filtered.map((note) => {
                                        const rich = parseContent(note.content);
                                        const isSelected = selected?.id === note.id;
                                        return (
                                            <Reorder.Item key={note.id} value={note} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}
                                                style={{
                                                    ...card, padding: 0, cursor: "grab", position: "relative", overflow: "hidden",
                                                    background: isSelected ? "rgba(245, 243, 255, 0.9)" : "rgba(255, 255, 255, 0.7)",
                                                    borderTopColor: isSelected ? "#c4b5fd" : "rgba(229, 231, 238, 0.6)",
                                                    borderRightColor: isSelected ? "#c4b5fd" : "rgba(229, 231, 238, 0.6)",
                                                    borderBottomColor: isSelected ? "#c4b5fd" : "rgba(229, 231, 238, 0.6)",
                                                    borderLeftWidth: "5px",
                                                    borderLeftStyle: "solid",
                                                    borderLeftColor: note.color === "#ffffff" ? "#cbd5e1" : note.color,
                                                }}
                                                whileHover={{ scale: 1.01, boxShadow: "0 8px 30px rgba(0,0,0,0.06)" }} whileDrag={{ scale: 1.03, boxShadow: "0 15px 40px rgba(0,0,0,0.12)", cursor: "grabbing" }}
                                                onClick={() => { setSelected(note); setIsEditing(false); }}
                                            >
                                                <div style={{ padding: "20px" }}>
                                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                                                        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
                                                            <GripVertical size={16} color="#d1d5db" style={{ flexShrink: 0, cursor: "grab" }} />
                                                            <h3 style={{ fontWeight: 800, fontSize: 16, color: "#1e2330", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{note.title}</h3>
                                                        </div>
                                                        <button onClick={(e) => { e.stopPropagation(); handleDelete(note.id); }} style={{ background: "rgba(239, 68, 68, 0.1)", border: "none", cursor: "pointer", color: "#ef4444", padding: 6, borderRadius: 8, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>

                                                    {rich.text && (
                                                        <div
                                                            className="note-preview-text"
                                                            style={{
                                                                fontSize: 14, color: "#5a6170", lineHeight: 1.6, marginTop: 12, paddingLeft: 24,
                                                                overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical"
                                                            }}
                                                            dangerouslySetInnerHTML={{ __html: rich.text }}
                                                        />
                                                    )}

                                                    {/* Attachments Preview Icons */}
                                                    <div style={{ display: "flex", gap: 8, marginTop: 14, paddingLeft: 24 }}>
                                                        {rich.images && rich.images.length > 0 && (
                                                            <div style={{ display: "flex", alignItems: "center", gap: 4, background: "#f3f4f6", padding: "4px 8px", borderRadius: 8, fontSize: 11, fontWeight: 600, color: "#6b7280" }}>
                                                                <ImageIcon size={12} /> {rich.images.length}
                                                            </div>
                                                        )}
                                                        {rich.links && rich.links.length > 0 && (
                                                            <div style={{ display: "flex", alignItems: "center", gap: 4, background: "#f3f4f6", padding: "4px 8px", borderRadius: 8, fontSize: 11, fontWeight: 600, color: "#6b7280" }}>
                                                                <LinkIcon size={12} /> {rich.links.length}
                                                            </div>
                                                        )}
                                                        <div style={{ flex: 1 }} />
                                                        <span style={{ fontSize: 12, color: "#9ca3af", fontWeight: 500 }}>
                                                            {new Date(note.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                                        </span>
                                                    </div>
                                                </div>
                                            </Reorder.Item>
                                        );
                                    })}
                                </AnimatePresence>
                            </Reorder.Group>
                        )}
                    </div>

                    {/* Big Active Editor Panel */}
                    <AnimatePresence>
                        {selected && (
                            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                                style={{ ...card, padding: 0, position: "sticky", top: 24, display: "flex", flexDirection: "column", background: "rgba(255, 255, 255, 0.95)", overflow: "hidden" }}>

                                {/* Editor Header */}
                                <div style={{ borderBottom: "1px solid rgba(229, 231, 238, 0.8)", padding: "18px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", background: selected.color === "#ffffff" ? "#f8fafc" : selected.color }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                        <div style={{ padding: 8, background: "rgba(255,255,255,0.5)", borderRadius: 10, backdropFilter: "blur(4px)" }}><Palette size={16} color="#1e2330" /></div>
                                        <h3 style={{ fontSize: 15, fontWeight: 800, color: "#1e2330", textTransform: "uppercase", letterSpacing: "0.05em" }}>Editor</h3>
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                                        {saving ? (
                                            <span style={{ fontSize: 12, fontWeight: 600, color: "#8b919e", display: "flex", alignItems: "center", gap: 6 }}><Loader2 size={14} style={{ animation: "spin 0.7s linear infinite" }} /> Syncing...</span>
                                        ) : (
                                            <span style={{ fontSize: 12, fontWeight: 600, color: "#22c55e", display: "flex", alignItems: "center", gap: 6 }}><CheckSquare size={14} /> Saved</span>
                                        )}
                                        <button onClick={() => setIsEditing(!isEditing)} style={{ padding: "6px 12px", borderRadius: 10, border: "1.5px solid rgba(229, 231, 238, 0.8)", background: isEditing ? "#e5e7eb" : "#ffffff", color: "#1e2330", fontSize: 13, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }} onMouseOver={e => e.currentTarget.style.background = isEditing ? "#d1d5db" : "#f3f4f6"} onMouseOut={e => e.currentTarget.style.background = isEditing ? "#e5e7eb" : "#ffffff"}>
                                            {isEditing ? "Reading Mode" : "Edit Note"}
                                        </button>
                                        <button onClick={() => { setSelected(null); setIsEditing(false); }} style={{ width: 34, height: 34, borderRadius: 12, border: "none", background: "rgba(255,255,255,0.7)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#5a6170", transition: "all 0.2s" }} onMouseOver={e => e.currentTarget.style.background = "#fff"} onMouseOut={e => e.currentTarget.style.background = "rgba(255,255,255,0.7)"}>
                                            <X size={16} />
                                        </button>
                                    </div>
                                </div>

                                {/* Editor Body */}
                                <div style={{ padding: "28px 24px", display: "flex", flexDirection: "column", gap: 20 }}>
                                    {isEditing ? (
                                        <input style={{ border: "none", outline: "none", fontSize: 26, fontWeight: 900, color: "#1e2330", background: "transparent", width: "100%" }} value={selected.title} onChange={(e) => handleUpdateNoteContent(selected, {}, e.target.value)} placeholder="Note Title" />
                                    ) : (
                                        <h1 style={{ fontSize: 32, fontWeight: 900, color: "#1e2330", margin: 0 }}>{selected.title}</h1>
                                    )}

                                    {isEditing ? (
                                        <TipTapEditor
                                            content={parseContent(selected.content).text || ""}
                                            onChange={(val) => handleUpdateNoteContent(selected, { text: val })}
                                        />
                                    ) : (
                                        <div
                                            className="prose prose-slate max-w-none text-slate-700 editor-read-only"
                                            style={{
                                                fontSize: 16, lineHeight: 1.8, color: "#334155"
                                            }}
                                            dangerouslySetInnerHTML={{ __html: parseContent(selected.content).text || "" }}
                                        />
                                    )}

                                    {/* Action Buttons */}
                                    {isEditing && (
                                        <div style={{ display: "flex", gap: 12, paddingTop: 16, borderTop: "1.5px dashed rgba(229, 231, 238, 0.8)" }}>
                                            <button onClick={() => setShowImgInput(!showImgInput)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 10, border: "1.5px solid #e5e7ee", background: showImgInput ? "#f3f4f6" : "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600, color: "#5a6170", transition: "all 0.15s" }}>
                                                <ImageIcon size={15} color="#8b5cf6" /> Add Image
                                            </button>
                                            <button onClick={() => setShowLinkInput(!showLinkInput)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 10, border: "1.5px solid #e5e7ee", background: showLinkInput ? "#f3f4f6" : "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600, color: "#5a6170", transition: "all 0.15s" }}>
                                                <LinkIcon size={15} color="#3b82f6" /> Add Link
                                            </button>
                                        </div>
                                    )}

                                    {/* Attachment Inputs */}
                                    <AnimatePresence>
                                        {showImgInput && (
                                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} style={{ display: "flex", gap: 10, overflow: "hidden" }}>
                                                <input style={{ ...inputStyle, padding: "10px 14px" }} placeholder="Paste Image URL (https://...)" value={imgUrl} onChange={e => setImgUrl(e.target.value)} />
                                                <button onClick={addImage} style={{ padding: "10px 16px", background: "#8b5cf6", color: "#fff", border: "none", borderRadius: 12, fontWeight: 700, cursor: "pointer" }}>Add</button>
                                            </motion.div>
                                        )}
                                        {showLinkInput && (
                                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} style={{ display: "flex", gap: 10, overflow: "hidden" }}>
                                                <input style={{ ...inputStyle, padding: "10px 14px", flex: 0.4 }} placeholder="Title (e.g. Figma File)" value={linkTitle} onChange={e => setLinkTitle(e.target.value)} />
                                                <input style={{ ...inputStyle, padding: "10px 14px", flex: 1 }} placeholder="URL (https://...)" value={linkUrl} onChange={e => setLinkUrl(e.target.value)} />
                                                <button onClick={addLink} style={{ padding: "10px 16px", background: "#3b82f6", color: "#fff", border: "none", borderRadius: 12, fontWeight: 700, cursor: "pointer" }}>Save</button>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {/* Rendered Attachments */}
                                    {(parseContent(selected.content).images?.length || parseContent(selected.content).links?.length) ? (
                                        <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 10, background: "#f8fafc", padding: 20, borderRadius: 16 }}>
                                            {/* Images Grid */}
                                            {parseContent(selected.content).images?.length ? (
                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 16 }}>
                                                    {parseContent(selected.content).images!.map((url, i) => (
                                                        <div key={i} style={{ position: "relative", borderRadius: 16, overflow: "hidden", border: "1.5px solid #e2e8f0", background: "#fff", boxShadow: "0 4px 12px rgba(0,0,0,0.05)", height: 180 }} data-group="true">
                                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                                            <img src={url} alt="Attachment" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} onError={(e) => { e.currentTarget.src = "https://via.placeholder.com/150?text=Invalid+Image" }} />
                                                            {isEditing && (
                                                                <button onClick={() => removeImage(i)} style={{ position: "absolute", top: 8, right: 8, background: "rgba(0,0,0,0.7)", color: "#fff", border: "none", borderRadius: "50%", width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(4px)", zIndex: 10, transition: "background 0.2s" }} onMouseOver={e => e.currentTarget.style.background = "#ef4444"} onMouseOut={e => e.currentTarget.style.background = "rgba(0,0,0,0.7)"}>
                                                                    <X size={14} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : null}

                                            {/* Links List */}
                                            {parseContent(selected.content).links?.length ? (
                                                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                                    {parseContent(selected.content).links!.map((link, i) => (
                                                        <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "#fff", borderRadius: 12, border: "1.5px solid #e2e8f0", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
                                                            <a href={link.url} target="_blank" rel="noopener noreferrer" style={{ display: "flex", alignItems: "center", gap: 12, color: "#1e2330", textDecoration: "none", fontWeight: 600, fontSize: 14, flex: 1, overflow: "hidden", padding: "4px 0" }}>
                                                                <div style={{ background: "#eff6ff", padding: 10, borderRadius: 10 }}><ExternalLink size={16} color="#3b82f6" /></div>
                                                                <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", transition: "color 0.2s" }} onMouseOver={e => e.currentTarget.style.color = "#3b82f6"} onMouseOut={e => e.currentTarget.style.color = "#1e2330"}>{link.title}</span>
                                                            </a>
                                                            {isEditing && (
                                                                <button onClick={() => removeLink(i)} style={{ background: "none", border: "none", color: "#9ca3af", cursor: "pointer", padding: 8, transition: "color 0.2s" }} onMouseOver={e => e.currentTarget.style.color = "#ef4444"} onMouseOut={e => e.currentTarget.style.color = "#9ca3af"}>
                                                                    <Trash2 size={16} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : null}
                                        </div>
                                    ) : null}

                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                </div>
            )}
        </div>
    );
}
