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
import Button from "@/components/ui/Button";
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
    const [color, setColor] = useState("#5D1C6A");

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
            setColor(credential.color || "#5D1C6A");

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
            setColor("#5D1C6A");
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
    }, [platform, username, password, url, notes, color, isNew, credential, secretKey, onCreate, onSave, onClose, toast]);

    if (!credential && !isNew) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto"
                onClick={onClose}
            >
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 15 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 15 }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-lg bg-white border border-[#EFE4D6] rounded-3xl shadow-2xl overflow-hidden my-8"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4.5 bg-[#FAF6EE] border-b border-[#EFE4D6]">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-[#F9F0FB] text-[#5D1C6A]">
                                <KeyRound size={20} />
                            </div>
                            <div>
                                <h3 className="text-base font-black text-[#2D0A35]">
                                    {isNew ? "Add New Credential" : `Edit ${platform}`}
                                </h3>
                                <p className="text-[11px] font-semibold text-[#7A4B85]">
                                    End-to-end client encrypted vault storage
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Form Body */}
                    <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                        {/* Platform / Service Title */}
                        <div>
                            <label className="block text-xs font-bold text-[#2D0A35] mb-1">
                                Platform / Service Name *
                            </label>
                            <input
                                type="text"
                                value={platform}
                                onChange={(e) => setPlatform(e.target.value)}
                                placeholder="e.g. GitHub, AWS, Google, Stripe"
                                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF6EE] border border-[#EFE4D6] text-[#2D0A35] text-xs font-bold focus:outline-none focus:border-[#5D1C6A] focus:bg-white focus:ring-2 focus:ring-[#5D1C6A]/10 transition-all"
                                required
                            />
                        </div>

                        {/* Username / Email */}
                        <div>
                            <label className="block text-xs font-bold text-[#2D0A35] mb-1">
                                Username or Email
                            </label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="e.g. admin@company.com"
                                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF6EE] border border-[#EFE4D6] text-[#2D0A35] text-xs font-bold focus:outline-none focus:border-[#5D1C6A] focus:bg-white focus:ring-2 focus:ring-[#5D1C6A]/10 transition-all"
                            />
                        </div>

                        {/* Password */}
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="block text-xs font-bold text-[#2D0A35]">
                                    Password / Secret Key
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setShowGenerator(!showGenerator)}
                                    className="text-xs font-extrabold text-[#CA5995] hover:text-[#B23B7C] flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                    <Sparkles size={13} />
                                    {showGenerator ? "Hide Generator" : "Generate Password"}
                                </button>
                            </div>
                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter or generate password"
                                    className="w-full px-3.5 pr-10 py-2.5 rounded-2xl bg-[#FAF6EE] border border-[#EFE4D6] text-[#2D0A35] text-xs font-bold focus:outline-none focus:border-[#5D1C6A] focus:bg-white focus:ring-2 focus:ring-[#5D1C6A]/10 transition-all"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>

                            {/* Password Strength Indicator */}
                            <div className="mt-2">
                                <PasswordStrengthBar password={password} />
                            </div>

                            {/* Password Generator Component */}
                            <AnimatePresence>
                                {showGenerator && (
                                    <PasswordGenerator
                                        onAccept={(pw) => {
                                            setPassword(pw);
                                            setShowGenerator(false);
                                            toast("Password generated & applied", "success");
                                        }}
                                    />
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Website URL */}
                        <div>
                            <label className="block text-xs font-bold text-[#2D0A35] mb-1">
                                Service URL (Optional)
                            </label>
                            <input
                                type="url"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder="https://github.com"
                                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF6EE] border border-[#EFE4D6] text-[#2D0A35] text-xs font-bold focus:outline-none focus:border-[#5D1C6A] focus:bg-white focus:ring-2 focus:ring-[#5D1C6A]/10 transition-all"
                            />
                        </div>

                        {/* Notes */}
                        <div>
                            <label className="block text-xs font-bold text-[#2D0A35] mb-1">
                                Additional Vault Notes
                            </label>
                            <textarea
                                rows={2}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Recovery codes, 2FA notes, or security pins..."
                                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF6EE] border border-[#EFE4D6] text-[#2D0A35] text-xs font-medium focus:outline-none focus:border-[#5D1C6A] focus:bg-white focus:ring-2 focus:ring-[#5D1C6A]/10 transition-all resize-none"
                            />
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex items-center justify-end gap-3 px-6 py-4 bg-[#FAF6EE] border-t border-[#EFE4D6]">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <Button
                            onClick={handleSave}
                            disabled={isSaving}
                            className="shadow-md shadow-[#5D1C6A]/20"
                        >
                            <Save size={15} />
                            {isSaving ? "Saving..." : isNew ? "Save Credential" : "Update"}
                        </Button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
