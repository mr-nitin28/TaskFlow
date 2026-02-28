"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Plus, Trash2, Search, FileText, Save, X, Loader2, Palette } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { Note } from "@/types";

const GUEST_NOTES_KEY = "taskflow_guest_notes";
const COLORS = [
    { value: "#ffffff", label: "White" },
    { value: "#fef3c7", label: "Yellow" },
    { value: "#dbeafe", label: "Blue" },
    { value: "#dcfce7", label: "Green" },
    { value: "#fce7f3", label: "Pink" },
    { value: "#ede9fe", label: "Purple" },
    { value: "#ffedd5", label: "Orange" },
];

const card = {
    background: "#ffffff", border: "1.5px solid #e5e7ee", borderRadius: 16,
    boxShadow: "0 1px 4px rgba(0,0,0,0.04), 0 4px 14px rgba(0,0,0,0.03)",
};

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
    const [saving, setSaving] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newContent, setNewContent] = useState("");
    const [newColor, setNewColor] = useState("#ffffff");
    const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);

    const fetchNotes = useCallback(async () => {
        if (user) {
            const { data } = await supabase.from("notes").select("*").eq("uid", user.id).order("created_at", { ascending: false });
            if (data) setNotes(data.map((d: any) => ({ id: d.id, uid: d.uid, title: d.title, content: d.content, color: d.color || "#ffffff", createdAt: new Date(d.created_at), updatedAt: new Date(d.updated_at) })));
        } else { setNotes(getGuestNotes()); }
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
        if (user) { await supabase.from("notes").insert({ uid: user.id, title: newTitle.trim(), content: newContent, color: newColor }); }
        else { const n: Note = { id: crypto.randomUUID(), uid: "guest", title: newTitle.trim(), content: newContent, color: newColor, createdAt: new Date(), updatedAt: new Date() }; const u = [n, ...notes]; setNotes(u); saveGuestNotes(u); }
        setNewTitle(""); setNewContent(""); setNewColor("#ffffff"); setShowNew(false); setSaving(false);
    };

    const handleDelete = async (id: string) => {
        if (user) { await supabase.from("notes").delete().eq("id", id); }
        else { const u = notes.filter((n) => n.id !== id); setNotes(u); saveGuestNotes(u); }
        if (selected?.id === id) setSelected(null);
    };

    const handleNoteUpdate = (note: Note, field: "title" | "content", value: string) => {
        const updated = notes.map((n) => n.id === note.id ? { ...n, [field]: value, updatedAt: new Date() } : n);
        setNotes(updated);
        setSelected((prev) => prev?.id === note.id ? { ...prev, [field]: value, updatedAt: new Date() } : prev);
        if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
        autoSaveTimer.current = setTimeout(async () => {
            setSaving(true);
            if (user) { await supabase.from("notes").update({ [field]: value, updated_at: new Date().toISOString() }).eq("id", note.id); }
            else { saveGuestNotes(updated); }
            setSaving(false);
        }, 800);
    };

    const filtered = notes.filter((n) => n.title.toLowerCase().includes(search.toLowerCase()) || n.content.toLowerCase().includes(search.toLowerCase()));

    const inputStyle = {
        width: "100%", padding: "11px 14px", fontSize: 14, fontWeight: 450 as const, border: "1.5px solid #e5e7ee",
        borderRadius: 12, background: "#ffffff", color: "#1e2330", outline: "none" as const,
        fontFamily: "'Inter', system-ui, sans-serif",
    };

    return (
        <div style={{ maxWidth: 1020, margin: "0 auto" }}>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <div>
                    <h1 style={{ fontSize: 26, fontWeight: 800, color: "#1e2330", letterSpacing: "-0.02em" }}>Notes</h1>
                    <p style={{ fontSize: 13, color: "#8b919e", marginTop: 4 }}>{notes.length} notes</p>
                </div>
                <button onClick={() => setShowNew(!showNew)} style={{
                    display: "inline-flex", alignItems: "center", gap: 8, padding: "11px 22px",
                    borderRadius: 12, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 14,
                    background: "linear-gradient(135deg, #a855f7 0%, #9333ea 100%)", color: "#fff",
                    boxShadow: "0 4px 14px rgba(168,85,247,0.35)", fontFamily: "'Inter', sans-serif",
                }}>
                    <Plus size={17} /> New Note
                </button>
            </div>

            {/* Guest Banner */}
            {!user && notes.length > 0 && (
                <div style={{ ...card, padding: "12px 18px", marginBottom: 18, borderLeft: "4px solid #a855f7", display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 13, color: "#6b7280" }}>💡 <a href="/signup" style={{ color: "#a855f7", fontWeight: 700, textDecoration: "none" }}>Sign up</a> to save notes permanently</span>
                </div>
            )}

            {/* Create Form */}
            {showNew && (
                <div style={{ ...card, padding: 24, marginBottom: 22 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: "#1e2330", marginBottom: 18 }}>Create New Note</h3>
                    <div style={{ display: "grid", gap: 16 }}>
                        <div>
                            <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 6 }}>Title *</label>
                            <input style={inputStyle} placeholder="Note title..." value={newTitle} onChange={(e) => setNewTitle(e.target.value)} autoFocus />
                        </div>
                        <div>
                            <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 6 }}>Content</label>
                            <textarea style={{ ...inputStyle, minHeight: 120, resize: "vertical" as const, lineHeight: 1.7 }} placeholder="Write your note..." value={newContent} onChange={(e) => setNewContent(e.target.value)} />
                        </div>
                        <div>
                            <label style={{ fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                                <Palette size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} /> Color
                            </label>
                            <div style={{ display: "flex", gap: 8 }}>
                                {COLORS.map((c) => (
                                    <button key={c.value} onClick={() => setNewColor(c.value)} title={c.label} style={{
                                        width: 34, height: 34, borderRadius: 10, border: newColor === c.value ? "2.5px solid #4f6ef7" : "2px solid #e5e7ee",
                                        background: c.value, cursor: "pointer", transition: "all 150ms ease",
                                        boxShadow: newColor === c.value ? "0 0 0 3px rgba(79,110,247,0.2)" : "none",
                                    }} />
                                ))}
                            </div>
                        </div>
                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", paddingTop: 4 }}>
                            <button onClick={() => setShowNew(false)} style={{ padding: "10px 18px", borderRadius: 10, border: "1.5px solid #e5e7ee", background: "#fff", cursor: "pointer", fontWeight: 600, fontSize: 13, color: "#5a6170", fontFamily: "'Inter', sans-serif" }}>Cancel</button>
                            <button onClick={handleCreate} disabled={saving || !newTitle.trim()} style={{
                                padding: "10px 20px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13,
                                background: "linear-gradient(135deg, #a855f7, #9333ea)", color: "#fff",
                                boxShadow: "0 3px 10px rgba(168,85,247,0.3)", opacity: saving || !newTitle.trim() ? 0.6 : 1, fontFamily: "'Inter', sans-serif",
                            }}>
                                {saving ? "Creating..." : "Create Note"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Search */}
            <div style={{ position: "relative", marginBottom: 20, maxWidth: 320 }}>
                <Search size={15} style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                <input style={{ ...inputStyle, paddingLeft: 38, fontSize: 13 }} placeholder="Search notes..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            {/* Content */}
            {loading ? (
                <div style={{ textAlign: "center" as const, padding: 60 }}>
                    <div style={{ width: 28, height: 28, border: "3px solid #e5e7ee", borderTopColor: "#a855f7", borderRadius: "50%", margin: "0 auto", animation: "spin 0.7s linear infinite" }} />
                    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: selected ? "340px 1fr" : "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
                    {filtered.length === 0 ? (
                        <div style={{ ...card, padding: "56px 24px", textAlign: "center" as const, gridColumn: "1/-1" }}>
                            <div style={{ width: 56, height: 56, borderRadius: 16, margin: "0 auto 14px", background: "#f7f8fb", display: "flex", alignItems: "center", justifyContent: "center", border: "1.5px solid #e5e7ee" }}>
                                <FileText size={24} color="#c8ccd8" />
                            </div>
                            <p style={{ fontSize: 15, fontWeight: 600, color: "#5a6170" }}>No notes yet</p>
                            <p style={{ fontSize: 13, color: "#8b919e", marginTop: 4 }}>Create your first note!</p>
                        </div>
                    ) : (
                        <>
                            {/* Notes List */}
                            <div style={{ display: "flex", flexDirection: "column" as const, gap: 10, ...(selected ? {} : { display: "contents" }) }}>
                                {filtered.map((note) => (
                                    <div key={note.id} onClick={() => setSelected(note)} style={{
                                        ...card, padding: "18px 20px", cursor: "pointer",
                                        borderLeft: `4px solid ${note.color === "#ffffff" ? "#a855f7" : note.color}`,
                                        background: selected?.id === note.id ? "#f8f7ff" : "#ffffff",
                                        borderColor: selected?.id === note.id ? "#c4b5fd" : "#e5e7ee",
                                        transition: "all 180ms ease",
                                    }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                                            <h3 style={{ fontWeight: 700, fontSize: 15, color: "#1e2330", marginBottom: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const, flex: 1, minWidth: 0 }}>{note.title}</h3>
                                            <button onClick={(e) => { e.stopPropagation(); handleDelete(note.id); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#c8ccd8", padding: 2, flexShrink: 0 }}>
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                        <p style={{ fontSize: 13, color: "#8b919e", lineHeight: 1.5, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" as any }}>
                                            {note.content || "No content"}
                                        </p>
                                        <div style={{ fontSize: 11, color: "#c8ccd8", marginTop: 10, fontWeight: 500 }}>
                                            {new Date(note.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Editor Panel */}
                            {selected && (
                                <div style={{ ...card, padding: 24, position: "sticky" as const, top: 0, alignSelf: "flex-start" as const }}>
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
                                        <h3 style={{ fontSize: 17, fontWeight: 800, color: "#1e2330" }}>Edit Note</h3>
                                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                            {saving ? (
                                                <span style={{ fontSize: 12, color: "#8b919e", display: "flex", alignItems: "center", gap: 4 }}><Loader2 size={13} style={{ animation: "spin 0.7s linear infinite" }} /> Saving...</span>
                                            ) : (
                                                <span style={{ fontSize: 12, color: "#22c55e", display: "flex", alignItems: "center", gap: 4 }}><Save size={13} /> Saved</span>
                                            )}
                                            <button onClick={() => setSelected(null)} style={{ width: 32, height: 32, borderRadius: 10, border: "1.5px solid #e5e7ee", background: "#f7f8fb", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#8b919e" }}>
                                                <X size={15} />
                                            </button>
                                        </div>
                                    </div>
                                    <input style={{ ...inputStyle, marginBottom: 14, fontWeight: 700, fontSize: 16 }} value={selected.title} onChange={(e) => handleNoteUpdate(selected, "title", e.target.value)} />
                                    <textarea style={{ ...inputStyle, minHeight: 360, resize: "vertical" as const, lineHeight: 1.8 }} value={selected.content} onChange={(e) => handleNoteUpdate(selected, "content", e.target.value)} placeholder="Start writing..." />
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
