import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { Color } from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import { ResizableImage } from './ResizableImageExtension';
import {
    Bold, Italic, Underline as UnderlineIcon, Strikethrough,
    List, ListOrdered, AlignLeft, AlignCenter, AlignRight,
    Heading1, Heading2, Link as LinkIcon, Image as ImageIcon,
    Quote, Code, Trash2, Table as TableIcon,
    Rows, Columns, Trash, Combine, Paperclip,
    SplitSquareHorizontal, Minus, Type, Palette
} from 'lucide-react';
import { useRef, useEffect, useState } from 'react';
import { useData } from '@/context/DataContext';

// ─── Cursor position persistence helpers ───
export function saveCursorPosition(noteId: string, from: number, to: number) {
    try { sessionStorage.setItem(`note_cursor_${noteId}`, JSON.stringify({ from, to })); } catch { /* ignore */ }
}
export function getCursorPosition(noteId: string): { from: number; to: number } | null {
    try {
        const raw = sessionStorage.getItem(`note_cursor_${noteId}`);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch { return null; }
}

// ─── Preset text colors ───
const TEXT_COLORS = [
    { value: '', label: 'Default', swatch: '#1e2330' },
    { value: '#ef4444', label: 'Red', swatch: '#ef4444' },
    { value: '#f97316', label: 'Orange', swatch: '#f97316' },
    { value: '#eab308', label: 'Yellow', swatch: '#eab308' },
    { value: '#22c55e', label: 'Green', swatch: '#22c55e' },
    { value: '#3b82f6', label: 'Blue', swatch: '#3b82f6' },
    { value: '#8b5cf6', label: 'Violet', swatch: '#8b5cf6' },
    { value: '#ec4899', label: 'Pink', swatch: '#ec4899' },
    { value: '#6b7280', label: 'Gray', swatch: '#6b7280' },
];

interface TipTapEditorProps {
    content: string;
    onChange: (content: string) => void;
    placeholder?: string;
    hideToolbar?: boolean;
    onEditorReady?: (editor: any) => void;
    backgroundColor?: string;
    noteId?: string;
}

export const MenuBar = ({ editor }: { editor: any }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const attachmentInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [showColorPicker, setShowColorPicker] = useState(false);
    const colorPickerRef = useRef<HTMLDivElement>(null);
    const { uploadAttachment } = useData();

    // Force re-render on every editor transaction so active-state indicators update
    const [, setTick] = useState(0);
    useEffect(() => {
        if (!editor) return;
        const handler = () => setTick((t) => t + 1);
        editor.on('transaction', handler);
        return () => { editor.off('transaction', handler); };
    }, [editor]);

    // Close color picker on outside click — MUST be before early return to preserve hook order
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (colorPickerRef.current && !colorPickerRef.current.contains(e.target as Node)) {
                setShowColorPicker(false);
            }
        };
        if (showColorPicker) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showColorPicker]);

    if (!editor) return null;

    const btnStyle = (isActive: boolean) => ({
        padding: "7px",
        borderRadius: "8px",
        background: isActive ? "linear-gradient(135deg, #a855f7, #8b5cf6)" : "transparent",
        color: isActive ? "#ffffff" : "#64748b",
        border: isActive ? "1px solid rgba(139, 92, 246, 0.3)" : "1px solid transparent",
        cursor: "pointer",
        display: "flex" as const,
        alignItems: "center" as const,
        justifyContent: "center" as const,
        transition: "all 0.15s ease",
        flexShrink: 0,
        boxShadow: isActive ? "0 2px 6px rgba(139, 92, 246, 0.3)" : "none",
        transform: isActive ? "scale(1.05)" : "scale(1)",
    });

    // Use onMouseDown + preventDefault to prevent editor from losing focus
    // This eliminates the "delayed" feel — formatting applies instantly
    const mkHandler = (action: () => void) => ({
        onMouseDown: (e: React.MouseEvent) => {
            e.preventDefault();
            action();
        },
    });

    const addLink = () => {
        const url = window.prompt('URL');
        if (url === null) return;
        if (url === '') {
            editor.chain().focus().extendMarkRange('link').unsetLink().run();
            return;
        }
        editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = () => {
                editor.chain().focus().setImage({ src: reader.result as string }).run();
            };
            reader.readAsDataURL(file);
        }
    };

    const addImageUrl = () => {
        const url = window.prompt('Image URL');
        if (url) {
            editor.chain().focus().setImage({ src: url }).run();
        }
    };

    const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        try {
            const publicUrl = await uploadAttachment(file);
            if (publicUrl) {
                editor.chain().focus()
                    .insertContent(`<a href="${publicUrl}" target="_blank" rel="noopener noreferrer">📎 ${file.name}</a> `)
                    .run();
            } else {
                alert("Only authenticated users can upload attachments.");
            }
        } catch (error) {
            console.error("Upload failed", error);
            alert("Failed to upload attachment.");
        } finally {
            setIsUploading(false);
            if (attachmentInputRef.current) attachmentInputRef.current.value = "";
        }
    };

    // Delete the currently selected image node
    const deleteSelectedImage = () => {
        const { state } = editor;
        const { selection } = state;
        const node = state.doc.nodeAt(selection.from);
        if (node?.type.name === 'image') {
            editor.chain().focus().deleteSelection().run();
        }
    };

    const isImageSelected = editor.isActive('image');

    // Get current text color for the picker button indicator
    const currentColor = editor.getAttributes('textStyle')?.color || '';

    return (
        <div style={{
            display: "flex", flexWrap: "wrap", gap: 3, padding: "8px 14px",
            borderBottom: "1px solid rgba(229, 231, 238, 0.8)",
            background: "linear-gradient(to bottom, #fafbfc, #f8fafc)", borderTopLeftRadius: 12, borderTopRightRadius: 12,
            position: "sticky", top: 0, zIndex: 10, alignItems: "center",
        }}>
            {/* Bold / Italic / Underline / Strikethrough — onMouseDown to avoid focus loss */}
            <button style={btnStyle(editor.isActive('bold'))} {...mkHandler(() => editor.chain().focus().toggleBold().run())} title="Bold"><Bold size={16} /></button>
            <button style={btnStyle(editor.isActive('italic'))} {...mkHandler(() => editor.chain().focus().toggleItalic().run())} title="Italic"><Italic size={16} /></button>
            <button style={btnStyle(editor.isActive('underline'))} {...mkHandler(() => editor.chain().focus().toggleUnderline().run())} title="Underline"><UnderlineIcon size={16} /></button>
            <button style={btnStyle(editor.isActive('strike'))} {...mkHandler(() => editor.chain().focus().toggleStrike().run())} title="Strikethrough"><Strikethrough size={16} /></button>

            <div style={{ width: 1, background: "#e2e8f0", margin: "4px 6px" }} />

            {/* Headings */}
            <button style={btnStyle(editor.isActive('heading', { level: 1 }))} {...mkHandler(() => editor.chain().focus().toggleHeading({ level: 1 }).run())} title="Heading 1"><Heading1 size={16} /></button>
            <button style={btnStyle(editor.isActive('heading', { level: 2 }))} {...mkHandler(() => editor.chain().focus().toggleHeading({ level: 2 }).run())} title="Heading 2"><Heading2 size={16} /></button>

            <div style={{ width: 1, background: "#e2e8f0", margin: "4px 6px" }} />

            {/* Lists */}
            <button style={btnStyle(editor.isActive('bulletList'))} {...mkHandler(() => editor.chain().focus().toggleBulletList().run())} title="Bullet List"><List size={16} /></button>
            <button style={btnStyle(editor.isActive('orderedList'))} {...mkHandler(() => editor.chain().focus().toggleOrderedList().run())} title="Ordered List"><ListOrdered size={16} /></button>
            <button style={btnStyle(editor.isActive('blockquote'))} {...mkHandler(() => editor.chain().focus().toggleBlockquote().run())} title="Quote"><Quote size={16} /></button>
            <button style={btnStyle(editor.isActive('codeBlock'))} {...mkHandler(() => editor.chain().focus().toggleCodeBlock().run())} title="Code Block"><Code size={16} /></button>

            <div style={{ width: 1, background: "#e2e8f0", margin: "4px 6px" }} />

            {/* Text Alignment */}
            <button style={btnStyle(editor.isActive({ textAlign: 'left' }))} {...mkHandler(() => editor.chain().focus().setTextAlign('left').run())} title="Align Left"><AlignLeft size={16} /></button>
            <button style={btnStyle(editor.isActive({ textAlign: 'center' }))} {...mkHandler(() => editor.chain().focus().setTextAlign('center').run())} title="Align Center"><AlignCenter size={16} /></button>
            <button style={btnStyle(editor.isActive({ textAlign: 'right' }))} {...mkHandler(() => editor.chain().focus().setTextAlign('right').run())} title="Align Right"><AlignRight size={16} /></button>

            <div style={{ width: 1, background: "#e2e8f0", margin: "4px 6px" }} />

            {/* Text Color Picker */}
            <div ref={colorPickerRef} style={{ position: "relative" }}>
                <button
                    style={{
                        ...btnStyle(showColorPicker || !!currentColor),
                        position: "relative",
                    }}
                    onMouseDown={(e) => { e.preventDefault(); setShowColorPicker(!showColorPicker); }}
                    title="Text Color"
                >
                    <Type size={16} />
                    {/* Color indicator bar under icon */}
                    <div style={{
                        position: "absolute", bottom: 2, left: "50%", transform: "translateX(-50%)",
                        width: 12, height: 3, borderRadius: 2,
                        background: currentColor || "#1e2330",
                    }} />
                </button>
                {showColorPicker && (
                    <div style={{
                        position: "absolute", top: "100%", left: 0, marginTop: 6,
                        background: "#fff", borderRadius: 10, padding: 8,
                        border: "1.5px solid #e5e7ee",
                        boxShadow: "0 8px 24px rgba(0,0,0,0.12), 0 2px 6px rgba(0,0,0,0.06)",
                        display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 4,
                        minWidth: 150, zIndex: 50,
                    }}>
                        {TEXT_COLORS.map((c) => (
                            <button
                                key={c.label}
                                title={c.label}
                                onMouseDown={(e) => {
                                    e.preventDefault();
                                    if (c.value === '') {
                                        editor.chain().focus().unsetColor().run();
                                    } else {
                                        editor.chain().focus().setColor(c.value).run();
                                    }
                                    setShowColorPicker(false);
                                }}
                                style={{
                                    width: 24, height: 24, borderRadius: 6,
                                    background: c.swatch, border: currentColor === c.value ? "2.5px solid #6366f1" : "1.5px solid #e2e8f0",
                                    cursor: "pointer", transition: "all 0.15s",
                                    transform: currentColor === c.value ? "scale(1.15)" : "scale(1)",
                                    boxShadow: currentColor === c.value ? "0 0 0 2px rgba(99,102,241,0.2)" : "0 1px 2px rgba(0,0,0,0.06)",
                                }}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Link */}
            <button style={btnStyle(editor.isActive('link'))} {...mkHandler(addLink)} title="Add Link"><LinkIcon size={16} /></button>

            {/* Table Controls */}
            <div style={{ width: 1, background: "#e2e8f0", margin: "4px 6px" }} />
            <button style={btnStyle(editor.isActive('table'))} {...mkHandler(() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())} title="Insert Table"><TableIcon size={16} /></button>

            {editor.isActive('table') && (
                <>
                    <button style={btnStyle(false)} {...mkHandler(() => editor.chain().focus().addColumnAfter().run())} title="Add Column"><Columns size={16} /></button>
                    <button style={btnStyle(false)} {...mkHandler(() => editor.chain().focus().addRowAfter().run())} title="Add Row"><Rows size={16} /></button>
                    <button style={{ ...btnStyle(false), color: "#f97316" }} {...mkHandler(() => editor.chain().focus().deleteColumn().run())} title="Delete Column">
                        <span style={{ position: "relative", display: "flex", alignItems: "center" }}>
                            <Columns size={14} /><Minus size={10} style={{ position: "absolute", bottom: -2, right: -4 }} />
                        </span>
                    </button>
                    <button style={{ ...btnStyle(false), color: "#f97316" }} {...mkHandler(() => editor.chain().focus().deleteRow().run())} title="Delete Row">
                        <span style={{ position: "relative", display: "flex", alignItems: "center" }}>
                            <Rows size={14} /><Minus size={10} style={{ position: "absolute", bottom: -2, right: -4 }} />
                        </span>
                    </button>
                    <button style={btnStyle(false)} {...mkHandler(() => editor.chain().focus().mergeCells().run())} title="Merge Cells"><Combine size={16} /></button>
                    <button style={btnStyle(false)} {...mkHandler(() => editor.chain().focus().splitCell().run())} title="Split Cell"><SplitSquareHorizontal size={16} /></button>
                    <button style={{ ...btnStyle(false), color: "#ef4444" }} {...mkHandler(() => editor.chain().focus().deleteTable().run())} title="Delete Table"><Trash size={16} /></button>
                </>
            )}

            <div style={{ width: 1, background: "#e2e8f0", margin: "4px 6px" }} />

            {/* Image Upload */}
            <div style={{ display: "flex", gap: 2 }}>
                <button style={btnStyle(false)} onMouseDown={(e) => { e.preventDefault(); fileInputRef.current?.click(); }} title="Upload Image"><ImageIcon size={16} /></button>
                <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" style={{ display: "none" }} />
            </div>

            {/* Document/File Attachment */}
            <div style={{ display: "flex", gap: 2, alignItems: "center" }}>
                <button
                    style={{ ...btnStyle(false), opacity: isUploading ? 0.5 : 1, cursor: isUploading ? 'not-allowed' : 'pointer' }}
                    onMouseDown={(e) => { e.preventDefault(); if (!isUploading) attachmentInputRef.current?.click(); }}
                    title={isUploading ? "Uploading..." : "Attach File"}
                    disabled={isUploading}
                >
                    {isUploading ? (
                        <span style={{ width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" style={{ animation: 'spin 1s linear infinite' }}>
                                <circle cx="12" cy="12" r="10" stroke="#9333ea" strokeWidth="3" fill="none" strokeDasharray="16 48" strokeLinecap="round" />
                            </svg>
                        </span>
                    ) : (
                        <Paperclip size={16} />
                    )}
                </button>
                <input type="file" ref={attachmentInputRef} onChange={handleAttachmentUpload} style={{ display: "none" }} />
            </div>

            {/* Delete selected image */}
            {isImageSelected && (
                <>
                    <div style={{ width: 1, background: "#e2e8f0", margin: "4px 6px" }} />
                    <button style={{ ...btnStyle(false), color: "#ef4444" }} {...mkHandler(deleteSelectedImage)} title="Delete Image"><Trash2 size={16} /></button>
                </>
            )}
        </div>
    );
};

export default function TipTapEditor({ content, onChange, placeholder = "Start typing...", hideToolbar = false, onEditorReady, backgroundColor, noteId }: TipTapEditorProps) {
    // Track the last HTML emitted by the editor to prevent content sync loops
    const lastEmittedHTML = useRef<string>(content);
    const onChangeRef = useRef(onChange);
    const onEditorReadyRef = useRef(onEditorReady);

    // Keep refs current without re-creating the editor
    useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
    useEffect(() => { onEditorReadyRef.current = onEditorReady; }, [onEditorReady]);

    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                bulletList: { keepMarks: true, keepAttributes: false },
                orderedList: { keepMarks: true, keepAttributes: false },
                // Disable built-in extensions we re-import standalone with custom config
                link: false,
            }),
            Underline,
            TextStyle,
            Color,
            TextAlign.configure({ types: ['heading', 'paragraph'] }),
            Link.configure({ openOnClick: false }),
            ResizableImage.configure({ inline: false, allowBase64: true }),
            Placeholder.configure({ placeholder }),
            Table.configure({ resizable: true }),
            TableRow,
            TableHeader,
            TableCell
        ],
        content: content,
        onUpdate: ({ editor }) => {
            const html = editor.getHTML();
            lastEmittedHTML.current = html;
            onChangeRef.current(html);

            // Save cursor position on every update
            if (noteId) {
                const { from, to } = editor.state.selection;
                saveCursorPosition(noteId, from, to);
            }
        },
        onSelectionUpdate: ({ editor }) => {
            // Also persist cursor on selection changes (clicks, arrow keys)
            if (noteId) {
                const { from, to } = editor.state.selection;
                saveCursorPosition(noteId, from, to);
            }
        },
        editorProps: {
            attributes: {
                class: 'prose prose-slate max-w-none focus:outline-none min-h-[300px] tiptap-editor-content',
                style: 'font-size: 1.05rem; line-height: 1.8; color: #1e2330; padding: 40px 48px;'
            },
            // Handle external file drops (images from file system)
            handleDrop: (view, event, _slice, moved) => {
                if (!moved && event.dataTransfer?.files?.length) {
                    const files = Array.from(event.dataTransfer.files).filter(f => f.type.startsWith('image/'));
                    if (files.length === 0) return false;
                    event.preventDefault();
                    const pos = view.posAtCoords({ left: event.clientX, top: event.clientY });
                    files.forEach((file) => {
                        const reader = new FileReader();
                        reader.onload = () => {
                            const { schema } = view.state;
                            const node = schema.nodes.image.create({ src: reader.result as string });
                            const insertPos = pos?.pos ?? view.state.selection.from;
                            const tr = view.state.tr.insert(insertPos, node);
                            view.dispatch(tr);
                        };
                        reader.readAsDataURL(file);
                    });
                    return true;
                }
                return false;
            },
            // Handle pasting images from clipboard
            handlePaste: (view, event) => {
                const items = event.clipboardData?.items;
                if (!items) return false;
                for (let i = 0; i < items.length; i++) {
                    const item = items[i];
                    if (item.type.startsWith('image/')) {
                        event.preventDefault();
                        const file = item.getAsFile();
                        if (file) {
                            const reader = new FileReader();
                            reader.onload = () => {
                                const { schema } = view.state;
                                const node = schema.nodes.image.create({ src: reader.result as string });
                                const tr = view.state.tr.replaceSelectionWith(node);
                                view.dispatch(tr);
                            };
                            reader.readAsDataURL(file);
                            return true;
                        }
                    }
                }
                return false;
            },
        }
    });

    // Restore cursor position when editor is ready and we have a noteId
    useEffect(() => {
        if (editor && noteId) {
            const saved = getCursorPosition(noteId);
            if (saved) {
                // Wait a tick for content to fully render
                requestAnimationFrame(() => {
                    try {
                        const docSize = editor.state.doc.content.size;
                        const safeFrom = Math.min(saved.from, docSize);
                        const safeTo = Math.min(saved.to, docSize);
                        editor.chain().focus().setTextSelection({ from: safeFrom, to: safeTo }).run();
                    } catch { /* ignore if position is invalid */ }
                });
            }
        }
    }, [editor, noteId]);

    // Sync content only for external changes (e.g., switching notes), not for our own edits
    useEffect(() => {
        if (editor && content !== lastEmittedHTML.current && content !== editor.getHTML()) {
            editor.commands.setContent(content);
            lastEmittedHTML.current = content;
        }
    }, [content, editor]);

    // Expose editor instance to parent — only fires when editor is created
    useEffect(() => {
        if (editor && onEditorReadyRef.current) {
            onEditorReadyRef.current(editor);
        }
    }, [editor]);

    // Compute background — use the prop if provided (for real-time color preview)
    const bgColor = backgroundColor && backgroundColor !== '#ffffff' ? backgroundColor : 'rgba(255, 255, 255, 0.9)';

    return (
        <div style={{
            border: hideToolbar ? "none" : "1.5px solid rgba(229, 231, 238, 0.8)",
            borderRadius: hideToolbar ? 0 : 12,
            background: bgColor,
            transition: "background 0.3s ease",
            overflow: hideToolbar ? "visible" : "hidden",
            display: "flex",
            flexDirection: "column"
        }}>
            {!hideToolbar && <MenuBar editor={editor} />}
            <div style={{ flex: hideToolbar ? undefined : 1, overflowY: hideToolbar ? "visible" : "auto", background: "transparent" }}>
                <EditorContent editor={editor} />
                <style>{`
                    .tiptap-editor-content p.is-editor-empty:first-child::before {
                        content: attr(data-placeholder);
                        float: left;
                        color: #adb5bd;
                        pointer-events: none;
                        height: 0;
                    }
                    .tiptap-editor-content a {
                        color: #3b82f6;
                        text-decoration: underline;
                        cursor: pointer;
                        transition: color 0.2s;
                    }
                    .tiptap-editor-content a:hover { color: #2563eb; }
                    .tiptap-editor-content ul { list-style-type: disc; padding-left: 28px; margin: 12px 0; list-style-position: outside; }
                    .tiptap-editor-content ol { list-style-type: decimal; padding-left: 28px; margin: 12px 0; list-style-position: outside; }
                    .tiptap-editor-content li { margin-bottom: 6px; }
                    .tiptap-editor-content li p { margin: 0; }
                    .tiptap-editor-content code { background: #f1f5f9; padding: 3px 6px; border-radius: 6px; font-family: 'Fira Code', monospace; font-size: 0.9em; color: #0ea5e9; }
                    .tiptap-editor-content pre { background: #0f172a; color: #f8fafc; padding: 16px; border-radius: 10px; overflow-x: auto; margin: 16px 0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
                    .tiptap-editor-content pre code { background: transparent; padding: 0; color: inherit; font-size: 0.9em; }
                    .tiptap-editor-content blockquote { border-left: 4px solid #a855f7; padding-left: 18px; margin-left: 0; margin-right: 0; font-style: italic; color: #475569; background: #faf5ff; padding-top: 8px; padding-bottom: 8px; border-radius: 0 8px 8px 0; }
                    .tiptap-editor-content h1 { font-size: 2.25em; font-weight: 800; margin-top: 1.5em; margin-bottom: 0.5em; color: #0f172a; letter-spacing: -0.02em; line-height: 1.2; }
                    .tiptap-editor-content h2 { font-size: 1.75em; font-weight: 700; margin-top: 1.5em; margin-bottom: 0.5em; color: #1e293b; letter-spacing: -0.01em; line-height: 1.3; }
                    .tiptap-editor-content h3 { font-size: 1.35em; font-weight: 600; margin-top: 1.25em; margin-bottom: 0.5em; color: #334155; line-height: 1.4; }
                    .tiptap-editor-content p { margin-bottom: 1em; margin-top: 0; line-height: 1.8; color: #334155; font-size: 1em; }
                    .tiptap-editor-content p:first-child { margin-top: 0; }
                    .tiptap-editor-content p:last-child { margin-bottom: 0; }
                    @media (max-width: 768px) {
                        .tiptap-editor-content { padding: 18px 16px !important; min-height: 200px !important; }
                    }
                    /* Drag-and-drop hint area */
                    .tiptap-editor-content .ProseMirror-gapcursor { position: relative; }
                    .tiptap-editor-content .ProseMirror-gapcursor:after { border-top: 2px solid #8b5cf6; }

                    /* Table Styles */
                    .tiptap-editor-content table {
                        border-collapse: collapse;
                        table-layout: fixed;
                        width: 100%;
                        margin: 1.5rem 0;
                        overflow: hidden;
                        border-radius: 8px;
                        border: 1px solid #e2e8f0;
                    }
                    .tiptap-editor-content table td,
                    .tiptap-editor-content table th {
                        min-width: 1em;
                        border: 1px solid #e2e8f0;
                        padding: 10px 14px;
                        vertical-align: top;
                        box-sizing: border-box;
                        position: relative;
                        background: #ffffff;
                    }
                    .tiptap-editor-content table th {
                        font-weight: 600;
                        text-align: left;
                        background-color: #f8fafc;
                        color: #1e293b;
                    }
                    .tiptap-editor-content table .selectedCell:after {
                        z-index: 2;
                        position: absolute;
                        content: "";
                        left: 0; right: 0; top: 0; bottom: 0;
                        background: rgba(168, 85, 247, 0.08);
                        pointer-events: none;
                    }
                    .tiptap-editor-content table tr:nth-child(even) td {
                        background: #fafbfc;
                    }
                    .tiptap-editor-content table tr:hover td {
                        background: #f1f5f9;
                    }
                    .tiptap-editor-content table .column-resize-handle {
                        position: absolute;
                        right: -2px;
                        top: 0;
                        bottom: -2px;
                        width: 4px;
                        background-color: #a855f7;
                        pointer-events: none;
                    }
                    p { margin: 0; }
                `}</style>
            </div>
        </div>
    );
}
