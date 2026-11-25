"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { Team, TeamMember } from "@/types";
import { Users, UserPlus, Trash2, Plus, Crown, ChevronRight } from "lucide-react";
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
    teams, createTeam, removeTeamMember, updateMemberRole, fetchTeamMembers,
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
  const loadMembers = useCallback(async () => {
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
  }, [selectedTeam, fetchTeamMembers, toast]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  // Determine current user's membership and role in the selected team
  const currentUserMembership = members.find((m) => m.userId === (user?.id || "guest"));
  const currentUserRole = currentUserMembership?.role;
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
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-[#2D0A35]">
      {/* ── Left Column: Teams List & Creation ── */}
      <div className="space-y-6">
        <div className="bg-white rounded-3xl border border-border-default p-6 shadow-xs">
          <h3 className="text-xs font-black text-text-secondary uppercase tracking-wider mb-4">
            My Teams ({teams.length})
          </h3>
          
          {teams.length === 0 ? (
            <div className="text-center py-6 text-text-secondary text-xs font-medium">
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
                        ? "border-[#5D1C6A] bg-plum-50 text-[#5D1C6A] font-extrabold shadow-xs"
                        : "border-border-default hover:bg-surface-sunken text-text-secondary hover:text-[#2D0A35]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-xl ${active ? "bg-[#5D1C6A] text-white shadow-xs" : "bg-surface-sunken text-text-secondary"}`}>
                        <Users size={16} />
                      </div>
                      <span className="truncate text-sm">{t.name}</span>
                    </div>
                    <ChevronRight size={14} className={active ? "text-[#5D1C6A]" : "text-slate-400"} />
                  </button>
                );
              })}
            </div>
          )}

          {/* Create Team Form */}
          <form onSubmit={handleCreateTeam} className="mt-6 pt-5 border-t border-border-default space-y-3">
            <label className="block text-xs font-bold text-[#2D0A35]">Create New Team</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="Team name..."
                className="flex-1 px-3.5 py-2.5 rounded-2xl bg-surface-sunken border border-border-default text-[#2D0A35] text-xs font-medium focus:outline-none focus:border-[#5D1C6A] focus:bg-white transition-all"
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
          <div className="bg-white rounded-3xl border border-border-default p-6 shadow-xs space-y-6">
            {/* Header Row */}
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-5 border-b border-border-default">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-black text-[#2D0A35]">{selectedTeam.name}</h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-plum-50 text-[#5D1C6A] border border-purple-200">
                    Active Workspace
                  </span>
                </div>
                <p className="text-xs text-text-secondary mt-1 font-semibold">
                  Roster & permissions management for {members.length} team members.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <Button onClick={() => setIsInviteModalOpen(true)} className="shadow-md shadow-[#5D1C6A]/20">
                  <UserPlus size={15} /> Invite Member
                </Button>
              </div>
            </div>

            {/* Members List */}
            <div className="space-y-3">
              <h3 className="text-xs font-black text-text-secondary uppercase tracking-wider">
                Team Members ({members.length})
              </h3>

              {loadingMembers ? (
                <div className="flex justify-center items-center py-10">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#5D1C6A]" />
                </div>
              ) : members.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs font-medium">
                  No members found in this team yet. Click &ldquo;Invite Member&rdquo; to add colleagues.
                </div>
              ) : (
                members.map((member) => {
                  const profile = member.profile;
                  const isSelf = member.userId === (user?.id || "guest");

                  return (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-4 rounded-2xl bg-surface-sunken/60 border border-border-default hover:bg-surface-sunken transition-colors"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-2xl bg-linear-to-tr from-[#5D1C6A] to-[#CA5995] text-white font-black text-sm flex items-center justify-center shadow-2xs">
                          {profile?.displayName?.charAt(0) || profile?.email?.charAt(0) || "U"}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-[#2D0A35]">
                              {profile?.displayName || profile?.email || "Team Member"}
                            </span>
                            {isSelf && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFF1D3] text-[#5D1C6A]">
                                You
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-text-secondary font-medium block">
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
                                ? "bg-[#FFF1D3] text-[#5D1C6A] border-cream-300"
                                : member.role === "manager"
                                ? "bg-[#FDF2F8] text-[#CA5995] border-pink-200"
                                : "bg-surface-sunken text-text-secondary border-border-default"
                            }`}
                          >
                            {member.role === "leader" && <Crown size={11} className="text-[#CA5995]" />}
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
          <div className="bg-white rounded-3xl border border-border-default p-12 text-center shadow-xs flex flex-col items-center justify-center gap-4">
            <div className="w-16 h-16 bg-plum-50 text-[#5D1C6A] border border-purple-200 rounded-2xl flex items-center justify-center">
              <Users size={32} />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#2D0A35]">No Team Selected</h2>
              <p className="text-xs text-text-secondary max-w-sm mt-1 mx-auto font-semibold leading-relaxed">
                Select a team from the left menu or create a new workspace to get started.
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
