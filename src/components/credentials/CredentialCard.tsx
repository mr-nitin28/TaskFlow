"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ExternalLink, Trash2, Copy, Check, Pencil, Globe, KeyRound } from "lucide-react";
import { Credential } from "@/types";
import { formatDistanceToNow } from "date-fns";

interface CredentialCardProps {
    credential: Credential;
    onEdit: () => void;
    onDelete: () => void;
    onCopyPassword: () => void;
}

export default function CredentialCard({ credential, onEdit, onDelete, onCopyPassword }: CredentialCardProps) {
    const [copied, setCopied] = useState(false);

    const faviconUrl = credential.url
        ? `https://www.google.com/s2/favicons?domain=${new URL(
              credential.url.startsWith("http") ? credential.url : `https://${credential.url}`
          ).hostname}&sz=64`
        : null;

    const handleCopyPassword = (e: React.MouseEvent) => {
        e.stopPropagation();
        onCopyPassword();
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        onDelete();
    };

    const handleOpenUrl = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (credential.url) {
            window.open(
                credential.url.startsWith("http") ? credential.url : `https://${credential.url}`,
                "_blank",
                "noopener,noreferrer"
            );
        }
    };

    const timeAgo = credential.createdAt
        ? formatDistanceToNow(new Date(credential.createdAt), { addSuffix: true })
        : "";

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            whileHover={{ y: -3 }}
            onClick={onEdit}
            className="group relative bg-white rounded-3xl border border-[#EFE4D6] shadow-xs hover:shadow-md hover:border-[#CA5995] cursor-pointer transition-all duration-300 overflow-hidden p-5"
        >
            {/* Top row: Favicon/Icon + Title */}
            <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#F9F0FB] border border-purple-200 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                        {faviconUrl ? (
                            <img
                                src={faviconUrl}
                                alt={credential.platform}
                                className="w-5 h-5 object-contain"
                                onError={(e) => {
                                    (e.target as HTMLElement).style.display = "none";
                                }}
                            />
                        ) : (
                            <KeyRound size={18} className="text-[#5D1C6A]" />
                        )}
                    </div>
                    <div>
                        <h4 className="font-extrabold text-[#2D0A35] text-base group-hover:text-[#5D1C6A] transition-colors leading-snug">
                            {credential.platform}
                        </h4>
                        <span className="inline-block mt-0.5 text-[10px] font-bold text-[#5D1C6A] bg-[#FFF1D3] px-2.5 py-0.5 rounded-full border border-[#FFE4A8]">
                            Vault Key
                        </span>
                    </div>
                </div>

                {/* Quick actions */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {credential.url && (
                        <button
                            onClick={handleOpenUrl}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-[#5D1C6A] hover:bg-[#F9F0FB] transition-colors cursor-pointer"
                            title="Visit Website"
                        >
                            <ExternalLink size={14} />
                        </button>
                    )}
                    <button
                        onClick={onEdit}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-[#5D1C6A] hover:bg-[#F9F0FB] transition-colors cursor-pointer"
                        title="Edit Credential"
                    >
                        <Pencil size={14} />
                    </button>
                    <button
                        onClick={handleDelete}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Delete Credential"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            </div>

            {/* Username / Login */}
            <div className="space-y-1.5 my-3 bg-[#FAF6EE] p-3 rounded-2xl border border-[#EFE4D6]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A4B85]">Username / Email</div>
                <div className="text-xs font-black text-[#2D0A35] truncate">{credential.username || "—"}</div>
            </div>

            {/* Bottom Row: Copy Password Action */}
            <div className="flex items-center justify-between pt-2">
                <span className="text-[10px] font-semibold text-[#7A4B85]">{timeAgo}</span>
                <button
                    onClick={handleCopyPassword}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        copied
                            ? "bg-emerald-500 text-white"
                            : "bg-[#5D1C6A] text-white hover:bg-[#461451] shadow-xs"
                    }`}
                >
                    {copied ? (
                        <>
                            <Check size={13} /> Copied!
                        </>
                    ) : (
                        <>
                            <Copy size={13} /> Copy Password
                        </>
                    )}
                </button>
            </div>
        </motion.div>
    );
}
