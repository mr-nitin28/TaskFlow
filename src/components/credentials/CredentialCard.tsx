"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ExternalLink, Trash2, Copy, Check, Pencil, Globe } from "lucide-react";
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
            className="group relative bg-white rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-lg hover:border-gray-300 cursor-pointer transition-all duration-300 overflow-hidden"
        >
            {/* Color accent top bar */}
            <div
                className="h-1 w-full"
                style={{ backgroundColor: credential.color || "#10B981" }}
            />

            <div className="p-5">
                {/* Header: Favicon + Platform */}
                <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div
                            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm border border-gray-100"
                            style={{ backgroundColor: `${credential.color || "#10B981"}10` }}
                        >
                            {faviconUrl ? (
                                <img
                                    src={faviconUrl}
                                    alt=""
                                    className="w-6 h-6 rounded-sm"
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).style.display = "none";
                                        (e.target as HTMLImageElement).nextElementSibling?.classList.remove("hidden");
                                    }}
                                />
                            ) : null}
                            <Globe
                                className={`w-5 h-5 ${faviconUrl ? "hidden" : ""}`}
                                style={{ color: credential.color || "#10B981" }}
                            />
                        </div>
                        <div className="min-w-0">
                            <h3 className="font-semibold text-primary-800 text-[15px] truncate max-w-[160px]">
                                {credential.platform || "Untitled"}
                            </h3>
                            <p className="text-xs text-primary-400 truncate max-w-[160px] mt-0.5">
                                {credential.username || "No username"}
                            </p>
                        </div>
                    </div>

                    {/* Hover Actions */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                            onClick={(e) => { e.stopPropagation(); onEdit(); }}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-primary-700 hover:bg-gray-100 transition-colors"
                            title="Edit"
                        >
                            <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {credential.url && (
                            <button
                                onClick={handleOpenUrl}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-colors"
                                title="Open URL"
                            >
                                <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                        )}
                        <button
                            onClick={handleDelete}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                            title="Delete"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>

                {/* Password Row */}
                <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3.5 py-2.5 border border-gray-100">
                    <div className="flex-1 flex items-center gap-2 min-w-0">
                        <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-600/70">
                            Pass
                        </span>
                        <span className="text-primary-400 tracking-[3px] font-mono text-xs">
                            ••••••••
                        </span>
                    </div>
                    <button
                        onClick={handleCopyPassword}
                        className="p-1.5 rounded-md text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 transition-all"
                        title="Copy Password"
                    >
                        {copied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                            <Copy className="w-3.5 h-3.5" />
                        )}
                    </button>
                </div>

                {/* Footer: URL + time */}
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                    {credential.url ? (
                        <span className="text-[11px] text-primary-400 truncate max-w-[160px] font-mono">
                            {credential.url.replace(/https?:\/\//, "").replace(/\/$/, "")}
                        </span>
                    ) : (
                        <span className="text-[11px] text-gray-300 italic">No URL</span>
                    )}
                    <span className="text-[10px] text-gray-300 shrink-0 ml-2">{timeAgo}</span>
                </div>
            </div>
        </motion.div>
    );
}
