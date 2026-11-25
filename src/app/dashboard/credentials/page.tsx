"use client";

import { useState, useMemo, useCallback } from "react";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Search, ShieldCheck, Lock, KeyRound } from "lucide-react";
import { Credential } from "@/types";
import { decryptData } from "@/lib/encryption";
import CredentialCard from "@/components/credentials/CredentialCard";
import CredentialModal from "@/components/credentials/CredentialModal";
import DeleteConfirmModal from "@/components/credentials/DeleteConfirmModal";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useBackHandler } from "@/hooks/useBackHandler";

type SortMode = "newest" | "oldest" | "alpha";

export default function CredentialsPage() {
    const { credentials, createCredential, updateCredential, deleteCredential, loading } = useData();
    const { user } = useAuth();
    const { toast } = useToast();
    const secretKey = user?.id || "guest-secret-key";

    const [searchQuery, setSearchQuery] = useState("");
    const [sortMode, setSortMode] = useState<SortMode>("newest");

    // Modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [editingCredential, setEditingCredential] = useState<Credential | null>(null);
    const [isNewCredential, setIsNewCredential] = useState(false);

    // Delete state
    const [deleteTarget, setDeleteTarget] = useState<Credential | null>(null);

    // ── Filtering ─────────────────────────────────
    const filteredCredentials = useMemo(() => {
        let result = [...credentials];

        // Search
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            result = result.filter(
                (c) =>
                    c.platform?.toLowerCase().includes(q) ||
                    c.username?.toLowerCase().includes(q) ||
                    c.url?.toLowerCase().includes(q)
            );
        }

        // Sort
        switch (sortMode) {
            case "newest":
                result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                break;
            case "oldest":
                result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
                break;
            case "alpha":
                result.sort((a, b) => (a.platform || "").localeCompare(b.platform || ""));
                break;
        }

        return result;
    }, [credentials, searchQuery, sortMode]);

    // ── Handlers ──────────────────────────────────
    const handleAddNew = useCallback(() => {
        setEditingCredential(null);
        setIsNewCredential(true);
        setModalOpen(true);
    }, []);

    const handleEdit = useCallback((credential: Credential) => {
        setEditingCredential(credential);
        setIsNewCredential(false);
        setModalOpen(true);
    }, []);

    // Browser back → close modal
    useBackHandler(modalOpen, () => {
        setModalOpen(false);
        setEditingCredential(null);
        setIsNewCredential(false);
    });
    useBackHandler(!!deleteTarget, () => setDeleteTarget(null));

    const handleCloseModal = useCallback(() => {
        setModalOpen(false);
        setEditingCredential(null);
        setIsNewCredential(false);
    }, []);

    const handleRequestDelete = useCallback((credential: Credential) => {
        setDeleteTarget(credential);
    }, []);

    const handleConfirmDelete = useCallback(async () => {
        if (!deleteTarget) return;
        await deleteCredential(deleteTarget.id);
        toast("Credential deleted", "success");
        setDeleteTarget(null);
    }, [deleteTarget, deleteCredential, toast]);

    const handleCopyPassword = useCallback(
        (credential: Credential) => {
            let pw = "";
            if (credential.rawPassword) {
                pw = credential.rawPassword;
            } else if (credential.encryptedPassword) {
                pw = decryptData(credential.encryptedPassword, secretKey);
            }
            if (pw) {
                navigator.clipboard.writeText(pw);
                toast("Password copied to clipboard", "info");
            } else {
                toast("No password saved", "error");
            }
        },
        [secretKey, toast]
    );

    const SORT_OPTIONS: { value: SortMode; label: string }[] = [
        { value: "newest", label: "Newest" },
        { value: "oldest", label: "Oldest" },
        { value: "alpha", label: "A → Z" },
    ];

    return (
        <>
            <div className="space-y-6">
                {/* ── Page Header ────────────────────────── */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border-default">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-plum-50 border border-purple-200 flex items-center justify-center shadow-xs">
                            <ShieldCheck className="w-6 h-6 text-[#5D1C6A]" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-black text-[#2D0A35] flex items-center gap-2">
                                Credentials Vault
                                <span className="ml-1 bg-[#FFF1D3] text-[#5D1C6A] px-3 py-0.5 rounded-full text-xs font-bold border border-cream-300">
                                    {credentials.length}
                                </span>
                            </h1>
                            <p className="text-xs text-text-secondary font-semibold mt-0.5">
                                Encrypted storage for passwords, logins, and service API keys.
                            </p>
                        </div>
                    </div>

                    <Button onClick={handleAddNew} className="shadow-md shadow-[#5D1C6A]/20">
                        <Plus className="w-4 h-4" /> Add Credential
                    </Button>
                </div>

                {/* ── Toolbar: Search + Sort ─────────────── */}
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary w-4 h-4" />
                        <input
                            type="text"
                            placeholder="Search by platform, username, or URL..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-white border border-border-default rounded-2xl pl-10 pr-4 py-2.5 text-xs font-bold text-[#2D0A35] placeholder:text-text-muted focus:outline-none focus:border-[#5D1C6A] focus:ring-2 focus:ring-[#5D1C6A]/10 transition-all shadow-xs"
                        />
                    </div>

                    <div className="flex items-center gap-1 bg-white border border-border-default rounded-2xl p-1 shadow-xs shrink-0">
                        {SORT_OPTIONS.map((opt) => (
                            <button
                                key={opt.value}
                                onClick={() => setSortMode(opt.value)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                                    sortMode === opt.value
                                        ? "bg-[#5D1C6A] text-white shadow-xs"
                                        : "text-text-secondary hover:text-[#2D0A35]"
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* ── Content ───────────────────────────── */}
                {loading && credentials.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 text-text-secondary gap-3">
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                        >
                            <Lock className="w-8 h-8 text-[#CA5995]" />
                        </motion.div>
                        <p className="text-xs font-bold">Unlocking your vault...</p>
                    </div>
                ) : filteredCredentials.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-border-default p-12 text-center shadow-xs flex flex-col items-center justify-center gap-4">
                        <div className="w-16 h-16 bg-plum-50 text-[#5D1C6A] border border-purple-200 rounded-2xl flex items-center justify-center">
                            <KeyRound size={32} />
                        </div>
                        <div>
                            <h2 className="text-lg font-black text-[#2D0A35]">Your vault is empty</h2>
                            <p className="text-xs text-text-secondary max-w-sm mt-1 mx-auto font-semibold leading-relaxed">
                                Store your first credential securely. Click the button below to get started.
                            </p>
                        </div>
                        <Button onClick={handleAddNew} className="mt-2 shadow-md shadow-[#5D1C6A]/20">
                            <Plus className="w-4 h-4" /> Add Your First Credential
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        <AnimatePresence mode="popLayout">
                            {filteredCredentials.map((c) => (
                                <CredentialCard
                                    key={c.id}
                                    credential={c}
                                    onEdit={() => handleEdit(c)}
                                    onDelete={() => handleRequestDelete(c)}
                                    onCopyPassword={() => handleCopyPassword(c)}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>

            {/* Credential Create/Edit Modal */}
            <CredentialModal
                credential={editingCredential}
                isNew={isNewCredential}
                onSave={updateCredential}
                onCreate={createCredential}
                onClose={handleCloseModal}
            />

            {/* Delete Confirmation Modal */}
            {deleteTarget && (
                <DeleteConfirmModal
                    isOpen={!!deleteTarget}
                    platformName={deleteTarget.platform || "credential"}
                    onConfirm={handleConfirmDelete}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}
        </>
    );
}
