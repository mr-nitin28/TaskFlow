"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useData } from "@/context/DataContext";
import { Team, TeamMember, Task } from "@/types";
import { Users, CheckSquare, Clock, CheckCircle2, AlertCircle, Play, User as UserIcon, Activity, Flame, ShieldCheck, ChevronDown } from "lucide-react";
import { STATUS_CONFIG, PRIORITY_CONFIG } from "@/lib/constants";
import ProgressRing from "@/components/dashboard/ProgressRing";
import { useWorkloadAnalytics } from "@/hooks/useWorkloadAnalytics";

import CustomSelect from "@/components/ui/CustomSelect";

export default function TeamReports() {
  const { teams, tasks, fetchTeamMembers, updateTask } = useData();

  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  
  // Options for CustomSelect
  const teamOptions = useMemo(() => {
    if (teams.length === 0) return [{ value: "", label: "No Teams Available" }];
    return teams.map((t) => ({ value: t.id, label: `👥 ${t.name}` }));
  }, [teams]);

  // Filters
  const [filterMemberId, setFilterMemberId] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("");

  // Set the first team as selected by default if available
  useEffect(() => {
    if (teams.length > 0 && !selectedTeam) {
      setSelectedTeam(teams[0]);
    }
  }, [teams, selectedTeam]);

  // Load team members
  useEffect(() => {
    const loadMembers = async () => {
      if (!selectedTeam) return;
      setLoadingMembers(true);
      try {
        const data = await fetchTeamMembers(selectedTeam.id);
        setMembers(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingMembers(false);
      }
    };
    loadMembers();
  }, [selectedTeam]);

  // Filter tasks belonging to the current team
  const teamTasks = useMemo(() => {
    if (!selectedTeam) return [];
    return tasks.filter((t) => t.teamId === selectedTeam.id);
  }, [tasks, selectedTeam]);

  // Statistics calculations
  const stats = useMemo(() => {
    const total = teamTasks.length;
    const todo = teamTasks.filter((t) => t.status === "todo").length;
    const inProgress = teamTasks.filter((t) => t.status === "in-progress").length;
    const done = teamTasks.filter((t) => t.status === "done").length;
    const progress = total > 0 ? Math.round((done / total) * 100) : 0;

    return { total, todo, inProgress, done, progress };
  }, [teamTasks]);

  // Workload Analytics hook
  const { memberWorkloads, teamCapacitySummary } = useWorkloadAnalytics(members, teamTasks);

  return (
    <div className="space-y-6 text-slate-900">
      {/* Team Selector Row */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">Team Workspace & Workload Reports</h3>
          <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mt-1">
            Analyze team capacity, workload distribution, and member performance metrics
          </p>
        </div>
        <CustomSelect
          options={teamOptions}
          value={selectedTeam?.id || ""}
          onChange={(val) => {
            const team = teams.find((t) => t.id === val);
            if (team) setSelectedTeam(team);
          }}
          className="w-full sm:w-64"
        />
      </div>

      {selectedTeam ? (
        <>
          {/* Workload Saturation Summary Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4.5 flex items-center gap-3.5 shadow-xs">
              <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700 font-bold">
                <Activity size={20} />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-medium">Active Tasks</div>
                <div className="text-xl font-black text-slate-900">{teamCapacitySummary.totalActiveTasks}</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-4.5 flex items-center gap-3.5 shadow-xs">
              <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700 font-bold">
                <ShieldCheck size={20} />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-medium">Optimal Members</div>
                <div className="text-xl font-black text-emerald-600">{teamCapacitySummary.optimalCount}</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-4.5 flex items-center gap-3.5 shadow-xs">
              <div className="p-3 rounded-xl bg-blue-100 text-blue-700 font-bold">
                <Users size={20} />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-medium">Underloaded</div>
                <div className="text-xl font-black text-blue-600">{teamCapacitySummary.underloadedCount}</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-4.5 flex items-center gap-3.5 shadow-xs">
              <div className="p-3 rounded-xl bg-rose-100 text-rose-700 font-bold">
                <Flame size={20} />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-medium">Overloaded</div>
                <div className="text-xl font-black text-rose-600">{teamCapacitySummary.overloadedCount}</div>
              </div>
            </div>
          </div>

          {/* Member Workload Breakdown Board */}
          <div className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                Member Capacity & Workload Saturation Index
              </h3>
            </div>
            {loadingMembers ? (
              <div className="flex justify-center items-center py-10">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-emerald-600" />
              </div>
            ) : members.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs font-medium">No team members registered.</div>
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 font-bold text-[11px] uppercase bg-slate-50/40">
                      <th className="p-4 pl-6">Member Name</th>
                      <th className="p-4 text-center">Workload Index</th>
                      <th className="p-4 text-center">Saturation Status</th>
                      <th className="p-4 text-center">On-Time Rate</th>
                      <th className="p-4 text-center">Active / Total</th>
                      <th className="p-4 pr-6 text-right">Completion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {members.map((member) => {
                      const profile = member.profile;
                      const memberTasks = teamTasks.filter((t) => t.assignedTo === member.userId);
                      const total = memberTasks.length;
                      const todo = memberTasks.filter((t) => t.status === "todo").length;
                      const inProgress = memberTasks.filter((t) => t.status === "in-progress").length;
                      const done = memberTasks.filter((t) => t.status === "done").length;
                      const completionPct = total > 0 ? Math.round((done / total) * 100) : 0;
                      const workload = memberWorkloads.find((w) => w.userId === member.userId);

                      const saturationBadge = workload?.saturationState === "overloaded"
                        ? { label: "Overloaded", bg: "bg-rose-50 text-rose-700 border-rose-200" }
                        : workload?.saturationState === "underloaded"
                        ? { label: "Underloaded", bg: "bg-blue-50 text-blue-700 border-blue-200" }
                        : { label: "Optimal", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" };

                      return (
                        <tr key={member.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="p-4 pl-6">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 font-extrabold text-xs uppercase flex items-center justify-center shadow-2xs">
                                {profile?.displayName?.charAt(0) || profile?.email?.charAt(0) || "U"}
                              </div>
                              <div>
                                <span className="font-extrabold block text-slate-900">
                                  {profile?.displayName || profile?.email || "Team Member"}
                                </span>
                                <span className="text-[10px] text-slate-500 font-medium block">{profile?.email}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-center font-extrabold text-slate-900">
                            {workload?.workloadIndex || 0}
                          </td>
                          <td className="p-4 text-center">
                            <span className={`inline-block px-2.5 py-1 text-[11px] font-bold border rounded-full ${saturationBadge.bg}`}>
                              {saturationBadge.label}
                            </span>
                          </td>
                          <td className="p-4 text-center font-extrabold text-emerald-600">
                            {workload?.onTimeCompletionRate || 100}%
                          </td>
                          <td className="p-4 text-center font-bold text-slate-800">
                            {todo + inProgress} / {total}
                          </td>
                          <td className="p-4 pr-6 text-right">
                            <div className="flex items-center justify-end gap-2.5">
                              <span className="font-extrabold text-xs text-slate-700">{completionPct}%</span>
                              <div className="w-16 h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${completionPct}%` }} />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
