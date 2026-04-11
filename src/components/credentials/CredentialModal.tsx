"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Credential } from "@/types";
import { useAuth } from "@/context/AuthContext";
import {
    X, Save, ExternalLink, Copy, Eye, EyeOff,
    User, Link as LinkIcon, ShieldCheck, Sparkles,
    Globe, KeyRound, FileText
} from "lucide-react";
import { encryptData, decryptData } from "@/lib/encryption";
import { NOTE_COLORS } from "@/lib/constants";
import PasswordStrengthBar from "./PasswordStrengthBar";
import PasswordGenerator from "./PasswordGenerator";
import { useToast } from "@/components/ui/Toast";

interface CredentialModalProps {
    credential: Credential | null;
    isNew: boolean;
    onSave: (id: string, updates: Partial<Credential>) => void;
    onCreate: (data: Partial<Credential>) => Promise<Credential | null>;
    onClose: () => void;
}

export default function CredentialModal({ credential, isNew, onSave, onCreate, onClose }: CredentialModalProps) {
    const { user } = useAuth();
    const { toast } = useToast();
    const secretKey = user?.id || "guest-secret-key";

    const [platform, setPlatform] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [url, setUrl] = useState("");
    const [notes, setNotes] = useState("");
    const [color, setColor] = useState("#10B981");

    const [showPassword, setShowPassword] = useState(false);
    const [showGenerator, setShowGenerator] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Initialize form from credential
    useEffect(() => {
        if (credential && !isNew) {
            setPlatform(credential.platform || "");
            setUsername(credential.username || "");
            setUrl(credential.url || "");
            setNotes(credential.notes || "");
            setColor(credential.color || "#10B981");

            if (credential.encryptedPassword) {
                const decrypted = decryptData(credential.encryptedPassword, secretKey);
                setPassword(decrypted);
            } else if (credential.rawPassword) {
                setPassword(credential.rawPassword);
            } else {
                setPassword("");
            }
        } else {
            // New credential — reset everything
            setPlatform("");
            setUsername("");
            setPassword("");
            setUrl("");
            setNotes("");
            setColor("#10B981");
        }
    }, [credential, isNew, secretKey]);

    const handleSave = useCallback(async () => {
        if (!platform.trim()) {
            toast("Platform name is required", "error");
            return;
        }

        setIsSaving(true);
        const encrypted = password ? encryptData(password, secretKey) : "";

        const updates: Partial<Credential> = {
            platform: platform.trim(),
            username: username.trim(),
            url: url.trim(),
            notes: notes.trim(),
            color,
            encryptedPassword: encrypted,
            rawPassword: password,
        };

        try {
            if (isNew) {
                await onCreate(updates);
                toast("Credential saved to vault", "success");
            } else if (credential) {
                onSave(credential.id, updates);
                toast("Credential updated", "success");
            }
            onClose();
        } catch {
            toast("Failed to save credential", "error");
        } finally {
            setIsSaving(false);
        }
    }, [platform, username, password, url, notes, color, secretKey, isNew, credential, onSave, onCreate, onClose, toast]);

    const handleCopy = (text: string, label: string) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        toast(`${label} copied to clipboard`, "info");
    };

    // Derive favicon
    const faviconUrl = url
        ? (() => {
              try {
                  const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
                  return `https://www.google.com/s2/favicons?domain=${parsed.hostname}&sz=64`;
              } catch {
                  return null;
              }
          })()
        : null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
                onClick={onClose}
            >
                {/* Backdrop */}
                <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />

                {/* Modal */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    onClick={(e) => e.stopPropagation()}
                    className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-200/60 overflow-hidden max-h-[100dvh] md:max-h-[90vh] flex flex-col"
                >
                    {/* Color accent bar */}
                    <div className="h-1 w-full" style={{ backgroundColor: color }} />

                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                        <div className="flex items-center gap-3">
                            <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center shadow-sm border border-gray-100"
                                style={{ backgroundColor: `${color}15` }}
                            >
                                {faviconUrl ? (
                                    <img
                                        src={faviconUrl}
                                        alt=""
                                        className="w-5 h-5 rounded-sm"
                                        onError={(e) => {
                                            (e.target as HTMLImageElement).style.display = "none";
                                        }}
                                    />
                                ) : (
                                    <ShieldCheck className="w-5 h-5" style={{ color }} />
                                )}
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-primary-800">
                                    {isNew ? "Add Credential" : "Edit Credential"}
                                </h2>
                                <p className="text-[11px] text-secondary-500 font-medium tracking-wide flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-secondary-500 animate-pulse" />
                                    END-TO-END ENCRYPTED
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Body */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-5">
                        {/* Platform Name */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-primary-500 uppercase tracking-wider flex items-center gap-1.5">
                                <Globe className="w-3.5 h-3.5" /> Platform Name
                            </label>
                            <input
                                type="text"
                                value={platform}
                                onChange={(e) => setPlatform(e.target.value)}
                                placeholder="e.g. Google, GitHub, AWS"
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-primary-800 placeholder-gray-400 outline-none focus:border-secondary-400 focus:ring-2 focus:ring-secondary-400/20 transition-all text-sm font-medium"
                                autoFocus
                            />
                        </div>

                        {/* Login URL */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-primary-500 uppercase tracking-wider flex items-center gap-1.5">
                                <LinkIcon className="w-3.5 h-3.5" /> Login URL
                            </label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="url"
                                    value={url}
                                    onChange={(e) => setUrl(e.target.value)}
                                    placeholder="https://accounts.google.com"
                                    className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-primary-800 placeholder-gray-400 outline-none focus:border-secondary-400 focus:ring-2 focus:ring-secondary-400/20 transition-all text-sm font-mono"
                                />
                                {url && (
                                    <a
                                        href={url.startsWith("http") ? url : `https://${url}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="p-3 rounded-xl bg-blue-50 text-blue-500 border border-blue-100 hover:bg-blue-100 transition-colors shrink-0"
                                    >
                                        <ExternalLink className="w-4 h-4" />
                                    </a>
                                )}
                            </div>
                        </div>

                        {/* Username / Email */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-primary-500 uppercase tracking-wider flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5" /> Username / Email
                            </label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="user@example.com"
                                    className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-primary-800 placeholder-gray-400 outline-none focus:border-secondary-400 focus:ring-2 focus:ring-secondary-400/20 transition-all text-sm"
                                />
                                <button
                                    type="button"
                                    onClick={() => handleCopy(username, "Username")}
                                    className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-400 hover:text-primary-700 hover:bg-gray-100 transition-colors shrink-0"
                                >
                                    <Copy className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Password */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-primary-500 uppercase tracking-wider flex items-center gap-1.5">
                                <KeyRound className="w-3.5 h-3.5" /> Password
                            </label>
                            <div className="flex items-center gap-2">
                                <div className="relative flex-1">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="••••••••••••"
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-4 pr-11 py-3 text-primary-800 placeholder-gray-400 outline-none focus:border-secondary-400 focus:ring-2 focus:ring-secondary-400/20 transition-all text-sm font-mono"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-primary-700 transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleCopy(password, "Password")}
                                    className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-400 hover:text-primary-700 hover:bg-gray-100 transition-colors shrink-0"
                                >
                                    <Copy className="w-4 h-4" />
                                </button>
                            </div>

                            {/* Strength Bar */}
                            <PasswordStrengthBar password={password} />

                            {/* Generator Toggle */}
                            <button
                                type="button"
                                onClick={() => setShowGenerator(!showGenerator)}
                                className="flex items-center gap-1.5 text-xs font-medium text-secondary-600 hover:text-secondary-700 transition-colors mt-1"
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                {showGenerator ? "Hide Generator" : "Generate Strong Password"}
                            </button>

                            <AnimatePresence>
                                {showGenerator && (
                                    <PasswordGenerator
                                        onAccept={(pw) => {
                                            setPassword(pw);
                                            setShowGenerator(false);
                                            toast("Password applied", "success");
                                        }}
                                    />
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Notes (optional) */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-primary-500 uppercase tracking-wider flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5" /> Notes <span className="text-gray-300 font-normal normal-case">(optional)</span>
                            </label>
                            <textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Recovery email, security questions, etc."
                                rows={2}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-primary-800 placeholder-gray-400 outline-none focus:border-secondary-400 focus:ring-2 focus:ring-secondary-400/20 transition-all text-sm resize-none"
                            />
                        </div>

                        {/* Color Selector */}
                        <div className="pt-3 border-t border-gray-100">
                            <label className="text-xs font-semibold text-primary-500 uppercase tracking-wider mb-3 block">
                                Identifier Color
                            </label>
                            <div className="flex gap-2.5 flex-wrap">
                                {NOTE_COLORS.map((c) => (
                                    <button
                                        key={c.value}
                                        type="button"
                                        onClick={() => setColor(c.accent)}
                                        className={`w-7 h-7 rounded-full transition-all border-2 ${
                                            color === c.accent
                                                ? "border-primary-800 scale-110 shadow-md"
                                                : "border-transparent hover:scale-105"
                                        }`}
                                        style={{ backgroundColor: c.accent }}
                                        title={c.label}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={isSaving}
                            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-secondary-600 hover:bg-secondary-700 disabled:opacity-50 transition-colors shadow-sm shadow-secondary-600/20"
                        >
                            <Save className="w-4 h-4" />
                            {isSaving ? "Saving..." : isNew ? "Save Credential" : "Update"}
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
