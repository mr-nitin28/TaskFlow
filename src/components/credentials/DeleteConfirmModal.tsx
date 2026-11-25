"use client";

import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";

interface DeleteConfirmModalProps {
    isOpen: boolean;
    platformName: string;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function DeleteConfirmModal({ isOpen, platformName, onConfirm, onCancel }: DeleteConfirmModalProps) {
    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-60 flex items-center justify-center p-4"
                onClick={onCancel}
            >
                <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" />

                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 10 }}
                    transition={{ type: "spring", stiffness: 400, damping: 28 }}
                    onClick={(e) => e.stopPropagation()}
                    className="relative bg-white rounded-3xl shadow-2xl border border-border-default w-full max-w-sm overflow-hidden p-6 text-center z-10"
                >
                    {/* Icon */}
                    <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center mx-auto mb-4">
                        <AlertTriangle className="w-7 h-7 text-rose-600" />
                    </div>

                    <h3 className="text-lg font-black text-[#2D0A35] mb-1">
                        Delete Credential
                    </h3>
                    <p className="text-xs text-text-secondary font-semibold mb-6 leading-relaxed">
                        Are you sure you want to permanently delete{" "}
                        <strong className="text-[#2D0A35]">{platformName || "this credential"}</strong>?
                        <br />
                        <span className="text-rose-500 font-bold">This action cannot be undone.</span>
                    </p>

                    {/* Actions */}
                    <div className="flex items-center gap-3">
                        <button
                            onClick={onCancel}
                            className="flex-1 px-4 py-2.5 rounded-xl text-xs font-extrabold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <Button
                            variant="destructive"
                            onClick={onConfirm}
                            className="flex-1 justify-center"
                        >
                            <Trash2 className="w-4 h-4" /> Delete
                        </Button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
