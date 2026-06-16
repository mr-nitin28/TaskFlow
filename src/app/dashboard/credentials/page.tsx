"use client";

import { useState, useMemo, useCallback } from "react";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Search, ShieldCheck, Lock, KeyRound, SlidersHorizontal } from "lucide-react";
import { Credential } from "@/types";
import { decryptData } from "@/lib/encryption";
import CredentialCard from "@/components/credentials/CredentialCard";
import CredentialModal from "@/components/credentials/CredentialModal";
import DeleteConfirmModal from "@/components/credentials/DeleteConfirmModal";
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
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-secondary-50 border border-secondary-100 flex items-center justify-center">
                            <ShieldCheck className="w-5 h-5 text-secondary-600" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-primary-800 flex items-center gap-2">
                                Credentials Vault
                                <span className="ml-1 bg-secondary-50 text-secondary-600 px-2.5 py-0.5 rounded-full text-xs font-semibold border border-secondary-100">
                                    {credentials.length}
                                </span>
                            </h1>
                            <p className="text-xs text-primary-400 mt-0.5">
                                Securely store and manage your passwords
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={handleAddNew}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-secondary-600 hover:bg-secondary-700 transition-all shadow-sm shadow-secondary-600/20 hover:shadow-md hover:shadow-secondary-600/30 shrink-0"
                    >
                        <Plus className="w-4 h-4" />
                        Add Credential
                    </button>
                </div>

                {/* ── Toolbar: Search + Sort ─────────────── */}
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                            type="text"
                            placeholder="Search by platform, username, or URL..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-primary-800 placeholder-gray-400 focus:outline-none focus:border-secondary-400 focus:ring-2 focus:ring-secondary-400/20 transition-all shadow-sm"
                        />
                    </div>

                    <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-sm shrink-0">
                        {SORT_OPTIONS.map((opt) => (
                            <button
                                key={opt.value}
                                onClick={() => setSortMode(opt.value)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                    sortMode === opt.value
                                        ? "bg-secondary-50 text-secondary-700 border border-secondary-100"
                                        : "text-gray-500 hover:text-gray-700 border border-transparent"
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* ── Content ───────────────────────────── */}
                {loading && credentials.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                        >
                            <Lock className="w-8 h-8 text-secondary-400" />
                        </motion.div>
                        <p className="text-sm font-medium">Unlocking your vault...</p>
                    </div>
                ) : filteredCredentials.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex flex-col items-center justify-center py-20 gap-4"
                    >
                        <div className="w-20 h-20 rounded-2xl bg-gray-100 border border-gray-200 flex items-center justify-center">
                            <KeyRound className="w-10 h-10 text-gray-300" />
                        </div>
                        <div className="text-center">
                            <h3 className="text-base font-semibold text-primary-600 mb-1">
                                {searchQuery ? "No credentials found" : "Your vault is empty"}
                            </h3>
                            <p className="text-sm text-gray-400 max-w-xs">
                                {searchQuery
                                    ? "Try a different search term"
                                    : "Store your first credential securely. Click the button above to get started."}
                            </p>
                        </div>
                        {!searchQuery && (
                            <button
                                onClick={handleAddNew}
                                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-secondary-600 hover:bg-secondary-700 transition-colors shadow-sm mt-2"
                            >
                                <Plus className="w-4 h-4" />
                                Add Your First Credential
                            </button>
                        )}
                    </motion.div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        <AnimatePresence mode="popLayout">
                            {filteredCredentials.map((cred) => (
                                <CredentialCard
                                    key={cred.id}
                                    credential={cred}
                                    onEdit={() => handleEdit(cred)}
                                    onDelete={() => handleRequestDelete(cred)}
                                    onCopyPassword={() => handleCopyPassword(cred)}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>

            {/* ── Modals ──────────────────────────────── */}
            <AnimatePresence>
                {modalOpen && (
                    <CredentialModal
                        credential={editingCredential}
                        isNew={isNewCredential}
                        onSave={updateCredential}
                        onCreate={createCredential}
                        onClose={handleCloseModal}
                    />
                )}
            </AnimatePresence>

            <DeleteConfirmModal
                isOpen={!!deleteTarget}
                platformName={deleteTarget?.platform || ""}
                onConfirm={handleConfirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </>
    );
}
