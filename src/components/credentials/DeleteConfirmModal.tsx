"use client";

import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Trash2, X } from "lucide-react";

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
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[60] flex items-center justify-center p-4"
                    onClick={onCancel}
                >
                    <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 10 }}
                        transition={{ type: "spring", stiffness: 400, damping: 28 }}
                        onClick={(e) => e.stopPropagation()}
                        className="relative bg-white rounded-2xl shadow-2xl border border-gray-200/60 w-full max-w-sm overflow-hidden"
                    >
                        {/* Danger accent bar */}
                        <div className="h-1 w-full bg-red-500" />

                        <div className="p-6 text-center">
                            {/* Icon */}
                            <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center mx-auto mb-4">
                                <AlertTriangle className="w-7 h-7 text-red-500" />
                            </div>

                            <h3 className="text-lg font-bold text-primary-800 mb-1">
                                Delete Credential
                            </h3>
                            <p className="text-sm text-primary-400 mb-6 leading-relaxed">
                                Are you sure you want to permanently delete{" "}
                                <strong className="text-primary-600">{platformName || "this credential"}</strong>?
                                <br />
                                <span className="text-xs text-red-400">This action cannot be undone.</span>
                            </p>

                            {/* Actions */}
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={onCancel}
                                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={onConfirm}
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors shadow-sm shadow-red-500/20"
                                >
                                    <Trash2 className="w-4 h-4" />
                                    Delete
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
