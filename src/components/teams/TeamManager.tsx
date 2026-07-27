"use client";

import React, { useState, useEffect } from "react";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { Team, TeamMember } from "@/types";
import { motion, AnimatePresence } from "framer-motion";
import { Users, UserPlus, Shield, Trash2, Plus, Crown, Mail, ChevronRight, Settings2, ShieldAlert, CheckCircle2, ChevronDown } from "lucide-react";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

import CustomSelect from "@/components/ui/CustomSelect";
import InviteMemberModal from "@/components/teams/InviteMemberModal";

const ROLE_OPTIONS = [
  { value: "member", label: "Member" },
  { value: "manager", label: "Manager" },
];

export default function TeamManager() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { 
    teams, createTeam, addTeamMember, removeTeamMember, updateMemberRole, fetchTeamMembers,
    inviteTeamMember, invitations, cancelInvitation 
  } = useData();

  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  // Form & modal states
  const [newTeamName, setNewTeamName] = useState("");
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  // Set the first team as selected by default if available
  useEffect(() => {
    if (teams.length > 0 && !selectedTeam) {
      setSelectedTeam(teams[0]);
    }
  }, [teams, selectedTeam]);

  // Load team members whenever selected team changes
  const loadMembers = async () => {
    if (!selectedTeam) return;
    setLoadingMembers(true);
    try {
      const data = await fetchTeamMembers(selectedTeam.id);
      setMembers(data);
    } catch (err) {
      console.error(err);
      toast("Failed to load team members", "error");
    } finally {
      setLoadingMembers(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, [selectedTeam]);

  // Determine current user's membership and role in the selected team
  const currentUserMembership = members.find((m) => m.userId === (user?.id || "guest"));
  const currentUserRole = currentUserMembership?.role; // 'leader' | 'manager' | 'member'
  const isPrivileged = currentUserRole === "leader" || currentUserRole === "manager";

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;

    setCreatingTeam(true);
    try {
      const team = await createTeam(newTeamName.trim());
      if (team) {
        toast(`Team "${team.name}" created successfully!`, "success");
        setSelectedTeam(team);
        setNewTeamName("");
      } else {
        toast("Failed to create team", "error");
      }
    } catch (err) {
      console.error(err);
      toast("Something went wrong", "error");
    } finally {
      setCreatingTeam(false);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!selectedTeam) return;
    if (confirm("Are you sure you want to remove this member?")) {
      try {
        await removeTeamMember(selectedTeam.id, userId);
        toast("Member removed", "success");
        await loadMembers();
      } catch (err) {
        console.error(err);
        toast("Failed to remove member", "error");
      }
    }
  };

  const handleUpdateRole = async (userId: string, newRole: string) => {
    if (!selectedTeam) return;
    try {
      await updateMemberRole(selectedTeam.id, userId, newRole);
      toast("Role updated", "success");
      await loadMembers();
    } catch (err) {
      console.error(err);
      toast("Failed to update role", "error");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-slate-900">
      {/* ── Left Column: Teams List & Creation ── */}
      <div className="space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">
            My Teams ({teams.length})
          </h3>
          
          {teams.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-xs font-medium">
              You are not a member of any teams yet. Create your first team below.
            </div>
          ) : (
            <div className="space-y-2.5">
              {teams.map((t) => {
                const active = selectedTeam?.id === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTeam(t)}
                    className={`w-full flex items-center justify-between p-3.5 rounded-2xl text-left border transition-all cursor-pointer ${
                      active
                        ? "border-emerald-500 bg-emerald-50/50 text-emerald-950 font-bold shadow-xs"
                        : "border-slate-200/80 hover:bg-slate-50 text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-xl ${active ? "bg-emerald-600 text-white shadow-xs" : "bg-slate-100 text-slate-500"}`}>
                        <Users size={16} />
                      </div>
                      <span className="truncate text-sm">{t.name}</span>
                    </div>
                    <ChevronRight size={14} className={active ? "text-emerald-600" : "text-slate-400"} />
                  </button>
                );
              })}
            </div>
          )}

          {/* Create Team Form */}
          <form onSubmit={handleCreateTeam} className="mt-6 pt-5 border-t border-slate-100 space-y-3">
            <label className="block text-xs font-bold text-slate-700">Create New Team</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="Team name..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-medium focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
              />
              <Button type="submit" disabled={creatingTeam || !newTeamName.trim()}>
                <Plus size={16} />
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* ── Right Column: Selected Team Details & Roster ── */}
      <div className="lg:col-span-2">
        {selectedTeam ? (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-6">
            {/* Header Row */}
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-5 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900">{selectedTeam.name}</h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Active Workspace
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  Roster & permissions management for {members.length} team members.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsInviteModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  <UserPlus size={15} /> Invite Member
                </button>
              </div>
            </div>

            {/* Members List */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Team Members ({members.length})
              </h3>

              {loadingMembers ? (
                <div className="flex justify-center items-center py-10">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-emerald-600" />
                </div>
              ) : members.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs font-medium">
                  No members found in this team yet. Click "Invite Member" to add colleagues.
                </div>
              ) : (
                members.map((member) => {
                  const profile = member.profile;
                  const isSelf = member.userId === (user?.id || "guest");

                  return (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-4 rounded-2xl bg-slate-50/60 border border-slate-200/80 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 font-extrabold text-sm flex items-center justify-center shadow-2xs">
                          {profile?.displayName?.charAt(0) || profile?.email?.charAt(0) || "U"}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-900">
                              {profile?.displayName || profile?.email || "Team Member"}
                            </span>
                            {isSelf && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                                You
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-slate-500 font-medium block">
                            {profile?.email}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Role Selector or Badge */}
                        {isPrivileged && !isSelf && member.role !== "leader" ? (
                          <CustomSelect
                            options={ROLE_OPTIONS}
                            value={member.role}
                            onChange={(val) => handleUpdateRole(member.userId, val)}
                          />
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold capitalize border ${
                              member.role === "leader"
                                ? "bg-amber-100 text-amber-800 border-amber-200"
                                : member.role === "manager"
                                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                : "bg-slate-200/60 text-slate-700 border-slate-200"
                            }`}
                          >
                            {member.role === "leader" && <Crown size={11} className="text-amber-600" />}
                            {member.role}
                          </span>
                        )}

                        {/* Remove Action */}
                        {isPrivileged && !isSelf && member.role !== "leader" && (
                          <button
                            onClick={() => handleRemoveMember(member.userId)}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Remove Member"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center shadow-xs flex flex-col items-center justify-center gap-4">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-2xl flex items-center justify-center">
              <Users size={32} />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">No Team Selected</h2>
              <p className="text-xs text-slate-500 max-w-sm mt-1 mx-auto font-medium leading-relaxed">
                Select a team from the list on the left, or create a new team to manage users and assign workloads.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Email Invite Modal */}
      {selectedTeam && (
        <InviteMemberModal
          isOpen={isInviteModalOpen}
          onClose={() => setIsInviteModalOpen(false)}
          team={selectedTeam}
          invitations={invitations}
          onInvite={async (email: string, role: "manager" | "member") => {
            await inviteTeamMember(selectedTeam.id, email, role);
            toast(`Invitation dispatched to ${email}`, "success");
          }}
          onCancelInvite={async (inviteId: string) => {
            await cancelInvitation(inviteId);
            toast("Invitation cancelled", "success");
          }}
        />
      )}
    </div>
  );
}
