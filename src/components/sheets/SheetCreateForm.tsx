"use client";

import { Sparkles, FileText, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { NOTE_COLORS } from "@/lib/constants";
import { NoteStatus } from "@/types";
import Button from "@/components/ui/Button";

const inputCls = "w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm font-medium text-gray-900 outline-none transition-colors focus:border-secondary-500 focus:ring-2 focus:ring-secondary-500/10";
const labelCls = "block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2";

interface SheetCreateFormProps {
  visible: boolean;
  saving: boolean;
  title: string;
  color: string;
  status: NoteStatus;
  onTitleChange: (v: string) => void;
  onColorChange: (v: string) => void;
  onStatusChange: (v: NoteStatus) => void;
  onCreate: () => void;
  onCancel: () => void;
}

export default function SheetCreateForm({ visible, saving, title, color, status, onTitleChange, onColorChange, onStatusChange, onCreate, onCancel }: SheetCreateFormProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -20, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -20, height: 0 }}
          className="overflow-hidden mb-5 md:mb-7"
        >
          <div className="rounded-2xl border border-gray-200 bg-white p-5 md:p-7 shadow-sm">
            <h3 className="flex items-center gap-2.5 text-base md:text-lg font-extrabold text-gray-900 mb-5">
              <Sparkles size={18} className="text-secondary-500" /> Create New Sheet
            </h3>
            
            <div className="grid md:grid-cols-[1fr_250px] gap-5 mb-5 align-top">
              <div>
                <label className={labelCls}>Title</label>
                <input
                  className={`${inputCls} text-base md:text-lg font-bold`}
                  placeholder="Name your sheet..."
                  value={title}
                  onChange={(e) => onTitleChange(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") onCreate(); }}
                  autoFocus
                />
              </div>

              <div>
                <label className={labelCls}>Status</label>
                <div className="grid grid-cols-2 gap-2 h-[52px]">
                  <button
                    onClick={() => onStatusChange("active")}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 text-sm font-bold transition-all ${
                      status === "active"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-gray-100 bg-white text-gray-500 hover:border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <CheckCircle2 size={16} className={status === "active" ? "text-emerald-500" : "text-gray-400"} />
                    Active
                  </button>
                  <button
                    onClick={() => onStatusChange("draft")}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 text-sm font-bold transition-all ${
                      status === "draft"
                        ? "border-amber-500 bg-amber-50 text-amber-700"
                        : "border-gray-100 bg-white text-gray-500 hover:border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <FileText size={16} className={status === "draft" ? "text-amber-500" : "text-gray-400"} />
                    Draft
                  </button>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <label className={labelCls}>Color Theme</label>
              <div className="flex gap-2 md:gap-3 flex-wrap">
                {NOTE_COLORS.map((c) => (
                  <button
                    key={c.value}
                    onClick={() => onColorChange(c.value)}
                    title={c.label}
                    className={`size-8 md:size-10 rounded-lg md:rounded-xl shrink-0 cursor-pointer transition-all duration-200 ${color === c.value ? "ring-2 ring-secondary-500 ring-offset-2 scale-110" : "ring-1 ring-gray-200 hover:ring-gray-300"}`}
                    style={{ background: c.value === "#ffffff" ? "linear-gradient(135deg, #fff, #f9fafb)" : c.value }}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-col-reverse md:flex-row gap-2.5 md:justify-end pt-5 border-t border-gray-100 mt-2">
              <Button variant="secondary" size="md" onClick={onCancel} className="w-full md:w-auto">Cancel</Button>
              <Button variant="primary" size="md" loading={saving} disabled={!title.trim()} onClick={onCreate} className="w-full md:w-auto bg-gradient-to-r from-secondary-500 to-secondary-600 shadow-[0_4px_12px_rgba(16,185,129,0.25)] hover:shadow-[0_4px_16px_rgba(16,185,129,0.35)]">
                Create Sheet
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
