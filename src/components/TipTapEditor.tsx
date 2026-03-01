import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import { ResizableImage } from './ResizableImageExtension';
import {
    Bold, Italic, Underline as UnderlineIcon, Strikethrough,
    List, ListOrdered, AlignLeft, AlignCenter, AlignRight,
    Heading1, Heading2, Link as LinkIcon, Image as ImageIcon,
    Quote, Code, Trash2
} from 'lucide-react';
import { useRef, useEffect } from 'react';

interface TipTapEditorProps {
    content: string;
    onChange: (content: string) => void;
    placeholder?: string;
    hideToolbar?: boolean;
    onEditorReady?: (editor: any) => void;
}

export const MenuBar = ({ editor }: { editor: any }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    if (!editor) return null;

    const btnStyle = (isActive: boolean) => ({
        padding: "6px",
        borderRadius: "8px",
        background: isActive ? "rgba(168, 85, 247, 0.15)" : "transparent",
        color: isActive ? "#9333ea" : "#5a6170",
        border: "none",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transition: "all 0.2s"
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

    return (
        <div style={{
            display: "flex", flexWrap: "wrap", gap: 4, padding: "8px 12px",
            borderBottom: "1px solid rgba(229, 231, 238, 0.8)",
            background: "#f8fafc", borderTopLeftRadius: 12, borderTopRightRadius: 12,
            position: "sticky", top: 0, zIndex: 10
        }}>
            <button style={btnStyle(editor.isActive('bold'))} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold"><Bold size={16} /></button>
            <button style={btnStyle(editor.isActive('italic'))} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic"><Italic size={16} /></button>
            <button style={btnStyle(editor.isActive('underline'))} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline"><UnderlineIcon size={16} /></button>
            <button style={btnStyle(editor.isActive('strike'))} onClick={() => editor.chain().focus().toggleStrike().run()} title="Strikethrough"><Strikethrough size={16} /></button>

            <div style={{ width: 1, background: "#e2e8f0", margin: "4px 6px" }} />

            <button style={btnStyle(editor.isActive('heading', { level: 1 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1"><Heading1 size={16} /></button>
            <button style={btnStyle(editor.isActive('heading', { level: 2 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2"><Heading2 size={16} /></button>

            <div style={{ width: 1, background: "#e2e8f0", margin: "4px 6px" }} />

            <button style={btnStyle(editor.isActive('bulletList'))} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet List"><List size={16} /></button>
            <button style={btnStyle(editor.isActive('orderedList'))} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Ordered List"><ListOrdered size={16} /></button>
            <button style={btnStyle(editor.isActive('blockquote'))} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Quote"><Quote size={16} /></button>
            <button style={btnStyle(editor.isActive('codeBlock'))} onClick={() => editor.chain().focus().toggleCodeBlock().run()} title="Code Block"><Code size={16} /></button>

            <div style={{ width: 1, background: "#e2e8f0", margin: "4px 6px" }} />

            <button style={btnStyle(editor.isActive({ textAlign: 'left' }))} onClick={() => editor.chain().focus().setTextAlign('left').run()} title="Align Left"><AlignLeft size={16} /></button>
            <button style={btnStyle(editor.isActive({ textAlign: 'center' }))} onClick={() => editor.chain().focus().setTextAlign('center').run()} title="Align Center"><AlignCenter size={16} /></button>
            <button style={btnStyle(editor.isActive({ textAlign: 'right' }))} onClick={() => editor.chain().focus().setTextAlign('right').run()} title="Align Right"><AlignRight size={16} /></button>

            <div style={{ width: 1, background: "#e2e8f0", margin: "4px 6px" }} />

            <button style={btnStyle(editor.isActive('link'))} onClick={addLink} title="Add Link"><LinkIcon size={16} /></button>

            {/* Image Upload */}
            <div style={{ display: "flex", gap: 2 }}>
                <button style={btnStyle(false)} onClick={() => fileInputRef.current?.click()} title="Upload Image"><ImageIcon size={16} /></button>
                <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" style={{ display: "none" }} />
            </div>

            {/* Delete selected image */}
            {isImageSelected && (
                <>
                    <div style={{ width: 1, background: "#e2e8f0", margin: "4px 6px" }} />
                    <button style={{ ...btnStyle(false), color: "#ef4444" }} onClick={deleteSelectedImage} title="Delete Image"><Trash2 size={16} /></button>
                </>
            )}
        </div>
    );
};

export default function TipTapEditor({ content, onChange, placeholder = "Start typing...", hideToolbar = false, onEditorReady }: TipTapEditorProps) {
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
            StarterKit,
            Underline,
            TextAlign.configure({ types: ['heading', 'paragraph'] }),
            Link.configure({ openOnClick: false }),
            ResizableImage.configure({ inline: false, allowBase64: true }),
            Placeholder.configure({ placeholder })
        ],
        content: content,
        onUpdate: ({ editor }) => {
            const html = editor.getHTML();
            lastEmittedHTML.current = html;
            onChangeRef.current(html);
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

    return (
        <div style={{
            border: hideToolbar ? "none" : "1.5px solid rgba(229, 231, 238, 0.8)",
            borderRadius: hideToolbar ? 0 : 12,
            background: "rgba(255, 255, 255, 0.9)",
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
                    .tiptap-editor-content ul { list-style-type: disc; padding-left: 28px; margin: 12px 0; }
                    .tiptap-editor-content ol { list-style-type: decimal; padding-left: 28px; margin: 12px 0; }
                    .tiptap-editor-content li { margin-bottom: 6px; }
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
                `}</style>
            </div>
        </div>
    );
}
