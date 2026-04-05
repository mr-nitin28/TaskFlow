"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";

// ── Types ────────────────────────────────────────────
type ToastVariant = "success" | "error" | "info";

interface ToastItem {
    id: string;
    message: string;
    variant: ToastVariant;
}

interface ToastContextType {
    toast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// ── Provider ─────────────────────────────────────────
export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    const toast = useCallback((message: string, variant: ToastVariant = "success") => {
        const id = crypto.randomUUID();
        setToasts((prev) => [...prev, { id, message, variant }]);
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 2800);
    }, []);

    const dismiss = useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ toast }}>
            {children}
            {/* Toast Container */}
            <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2 pointer-events-none">
                <AnimatePresence mode="popLayout">
                    {toasts.map((t) => (
                        <ToastNotification key={t.id} item={t} onDismiss={dismiss} />
                    ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
}

// ── Toast Component ──────────────────────────────────
const VARIANT_CONFIG: Record<ToastVariant, { icon: React.ElementType; bg: string; border: string; text: string; iconColor: string }> = {
    success: {
        icon: CheckCircle2,
        bg: "bg-emerald-50",
        border: "border-emerald-200",
        text: "text-emerald-800",
        iconColor: "text-emerald-500",
    },
    error: {
        icon: XCircle,
        bg: "bg-red-50",
        border: "border-red-200",
        text: "text-red-800",
        iconColor: "text-red-500",
    },
    info: {
        icon: Info,
        bg: "bg-blue-50",
        border: "border-blue-200",
        text: "text-blue-800",
        iconColor: "text-blue-500",
    },
};

function ToastNotification({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
    const config = VARIANT_CONFIG[item.variant];
    const Icon = config.icon;

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg backdrop-blur-sm min-w-[280px] max-w-[380px] ${config.bg} ${config.border}`}
        >
            <Icon className={`w-5 h-5 shrink-0 ${config.iconColor}`} />
            <span className={`text-sm font-medium flex-1 ${config.text}`}>{item.message}</span>
            <button
                onClick={() => onDismiss(item.id)}
                className="p-0.5 rounded-md hover:bg-black/5 transition-colors shrink-0"
            >
                <X className="w-3.5 h-3.5 text-gray-400" />
            </button>
        </motion.div>
    );
}

// ── Hook ─────────────────────────────────────────────
export function useToast(): ToastContextType {
    const context = useContext(ToastContext);
    if (!context) throw new Error("useToast must be used within a ToastProvider");
    return context;
}
