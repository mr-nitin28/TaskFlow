"use client";

import { useCallback, useState } from "react";
import { Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import TipTapEditor, { MenuBar } from "@/components/editor/TipTapEditor";
import { Editor } from "@tiptap/react";
import { NOTE_COLORS } from "@/lib/constants";
import Button from "@/components/ui/Button";
import type { NoteStatus } from "@/types";

const inputCls = "w-full rounded-xl border border-border-default bg-surface px-3.5 py-3 text-sm font-medium text-text-primary outline-none transition-colors focus:border-secondary-500 focus:ring-2 focus:ring-secondary-500/10";
const labelCls = "block text-xs font-bold text-text-muted uppercase tracking-wider mb-2";

interface NoteCreateFormProps {
  visible: boolean;
  saving: boolean;
  onCreate: (title: string, text: string, color: string, status: NoteStatus) => Promise<void>;
  onCancel: () => void;
}

export default function NoteCreateForm({ visible, saving, onCreate, onCancel }: NoteCreateFormProps) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [color, setColor] = useState("#ffffff");
  const [status, setStatus] = useState<NoteStatus>("active");
  const [editorInstance, setEditorInstance] = useState<Editor | null>(null);

  const handleEditorReady = useCallback((editor: Editor) => setEditorInstance(editor), []);

  const handleSubmit = async () => {
    if (!title.trim()) return;
    await onCreate(title.trim(), text, color, status);
    setTitle("");
    setText("");
    setColor("#ffffff");
    setStatus("active");
    setEditorInstance(null);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -20, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -20, height: 0 }}
          className="overflow-hidden mb-5 md:mb-7"
        >
          <div className="rounded-2xl border border-border-default bg-surface p-5 md:p-7 shadow-sm">
            <h3 className="flex items-center gap-2.5 text-base md:text-lg font-extrabold text-text-primary mb-5">
              <Sparkles size={18} className="text-secondary-500" /> Create New Note
            </h3>

            <div className="grid gap-4 md:gap-5">
              {/* Title */}
              <div>
                <label className={labelCls}>Title</label>
                <input
                  className={`${inputCls} text-base md:text-lg font-bold`}
                  placeholder="Give your note a title..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                />
              </div>

              {/* Color picker */}
              <div>
                <label className={labelCls}>Color Theme</label>
                <div className="flex gap-2 md:gap-3 flex-wrap">
                  {NOTE_COLORS.map((c) => (
                    <button
                      key={c.value}
                      onClick={() => setColor(c.value)}
                      title={c.label}
                      className={`
                        size-8 md:size-10 rounded-lg md:rounded-xl shrink-0 cursor-pointer transition-all duration-200
                        ${color === c.value
                          ? "ring-2 ring-secondary-500 ring-offset-2 scale-110"
                          : "ring-1 ring-border-default hover:ring-primary-300"
                        }
                      `}
                      style={{
                        background: c.value === "#ffffff" ? "linear-gradient(135deg, #fff, #f9fafb)" : c.value,
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Formatting toolbar */}
              <div>
                <label className={`${labelCls} text-[11px]`}>Formatting</label>
                <div className="rounded-xl border border-border-default overflow-hidden">
                  <MenuBar editor={editorInstance} />
                </div>
              </div>

              {/* Content editor */}
              <div>
                <label className={labelCls}>Content</label>
                <div
                  className="rounded-xl border border-border-default overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.03)]"
                  style={{ background: color === "#ffffff" ? "#ffffff" : color }}
                >
                  <TipTapEditor
                    content={text}
                    onChange={setText}
                    placeholder="Start writing something brilliant..."
                    hideToolbar
                    onEditorReady={handleEditorReady}
                    backgroundColor={color}
                  />
                </div>
              </div>

              {/* Status */}
              <div>
                <label className={labelCls}>Initial Status</label>
                <div className="flex gap-2.5 flex-wrap">
                  {(["active", "draft"] as NoteStatus[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatus(s)}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold border cursor-pointer transition-all ${
                        status === s
                          ? "bg-secondary-50 border-secondary-500 text-secondary-700 ring-1 ring-secondary-500/30"
                          : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
                      }`}
                    >
                      {s === "active" ? "📝 Active" : "📋 Draft"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col-reverse md:flex-row gap-2.5 md:justify-end pt-2 border-t border-border-light">
                <Button variant="secondary" size="md" type="button" onClick={() => { onCancel(); setText(""); setEditorInstance(null); }} className="w-full md:w-auto">
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  loading={saving}
                  disabled={!title.trim()}
                  onClick={handleSubmit}
                  className="w-full md:w-auto bg-gradient-to-r from-secondary-500 to-secondary-600 shadow-md"
                >
                  Create Note
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
