"use client";

import React, { useState } from "react";
import { Team, TeamInvitation } from "@/types";
import { X, Mail, Shield, UserPlus, Clock, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import CustomSelect from "@/components/ui/CustomSelect";

const INVITE_ROLE_OPTIONS = [
  { value: "member", label: "Member (Can view, create & complete tasks)" },
  { value: "manager", label: "Manager (Can manage projects, invites & tasks)" },
];

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  team: Team;
  onInvite: (email: string, role: "manager" | "member") => Promise<void>;
  invitations: TeamInvitation[];
  onCancelInvite: (inviteId: string) => Promise<void>;
}

export default function InviteMemberModal({
  isOpen,
  onClose,
  team,
  onInvite,
  invitations,
  onCancelInvite,
}: InviteMemberModalProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"manager" | "member">("member");
  const [sending, setSending] = useState(false);

  if (!isOpen) return null;

  const teamInvites = invitations.filter((i) => i.teamId === team.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setSending(true);
    try {
      await onInvite(email.trim(), role);
      setEmail("");
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
              <UserPlus size={18} />
            </div>
            <h3 className="text-base font-extrabold text-slate-900">
              Invite Member to &ldquo;{team.name}&rdquo;
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 transition-colors p-1.5 rounded-xl hover:bg-slate-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Mail size={12} className="text-emerald-600" /> Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="colleague@company.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Shield size={12} className="text-emerald-600" /> Assign Workspace Role
            </label>
            <CustomSelect
              options={INVITE_ROLE_OPTIONS}
              value={role}
              onChange={(val) => setRole(val as "manager" | "member")}
              className="w-full"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <Button type="submit" disabled={sending}>
              {sending ? "Sending Invite..." : "Send Email Invitation"}
            </Button>
          </div>
        </form>

        {/* Pending Invitations Roster */}
        {teamInvites.length > 0 && (
          <div className="px-6 pb-6 border-t border-slate-100 pt-4 bg-slate-50/50">
            <h4 className="text-xs font-bold text-slate-500 mb-3 uppercase tracking-wider">
              Pending Invitations ({teamInvites.length})
            </h4>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {teamInvites.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 text-xs shadow-2xs"
                >
                  <div className="flex items-center gap-2.5">
                    <Clock size={14} className="text-amber-500 shrink-0" />
                    <div>
                      <div className="font-bold text-slate-900">{inv.email}</div>
                      <div className="text-[10px] text-slate-500 font-medium capitalize">
                        Role: {inv.role} · Token generated
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => onCancelInvite(inv.id)}
                    title="Cancel Invite"
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors rounded-lg cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
