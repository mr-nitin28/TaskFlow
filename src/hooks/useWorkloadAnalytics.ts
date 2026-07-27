"use client";

import { useMemo } from "react";
import { Task, TeamMember, WorkloadMetrics } from "@/types";
import { isBefore, startOfDay } from "date-fns";

export function useWorkloadAnalytics(members: TeamMember[], teamTasks: Task[]) {
  const memberWorkloads: WorkloadMetrics[] = useMemo(() => {
    const today = startOfDay(new Date());

    return members.map((member) => {
      const assignedTasks = teamTasks.filter((t) => t.assignedTo === member.userId);
      const activeTasks = assignedTasks.filter((t) => t.status !== "done");
      const completedTasks = assignedTasks.filter((t) => t.status === "done");

      // Calculate Workload Saturation Index
      let workloadIndex = 0;
      activeTasks.forEach((t) => {
        const priorityWeight = t.priority === "high" ? 3.0 : t.priority === "medium" ? 2.0 : 1.0;
        let urgencyMultiplier = 1.0;

        if (t.dueDate) {
          const dueDateObj = new Date(`${t.dueDate}T00:00:00`);
          const diffDays = Math.ceil((dueDateObj.getTime() - today.getTime()) / (1000 * 3600 * 24));
          if (diffDays <= 1) {
            urgencyMultiplier = 2.5;
          } else if (diffDays <= 3) {
            urgencyMultiplier = 1.5;
          }
        }

        workloadIndex += priorityWeight * urgencyMultiplier;
      });

      // Saturation state
      let saturationState: "underloaded" | "optimal" | "overloaded" = "optimal";
      if (workloadIndex < 5.0 && activeTasks.length < 3) {
        saturationState = "underloaded";
      } else if (workloadIndex > 12.0 || activeTasks.length > 6) {
        saturationState = "overloaded";
      }

      // On-time completion rate calculation
      let onTimeCount = 0;
      completedTasks.forEach((t) => {
        if (!t.dueDate) {
          onTimeCount += 1;
        } else {
          const due = new Date(`${t.dueDate}T23:59:59`);
          const updated = new Date(t.updatedAt);
          if (isBefore(updated, due)) {
            onTimeCount += 1;
          }
        }
      });

      const totalCompleted = completedTasks.length;
      const onTimeCompletionRate = totalCompleted > 0 ? Math.round((onTimeCount / totalCompleted) * 100) : 100;

      const displayName = member.profile?.displayName || member.profile?.email || "Team Member";
      const email = member.profile?.email || "";

      return {
        userId: member.userId,
        displayName,
        email,
        activeTaskCount: activeTasks.length,
        workloadIndex: Math.round(workloadIndex * 10) / 10,
        saturationState,
        onTimeCompletionRate,
      };
    });
  }, [members, teamTasks]);

  const teamCapacitySummary = useMemo(() => {
    const totalActiveTasks = teamTasks.filter((t) => t.status !== "done").length;
    const overloadedCount = memberWorkloads.filter((m) => m.saturationState === "overloaded").length;
    const optimalCount = memberWorkloads.filter((m) => m.saturationState === "optimal").length;
    const underloadedCount = memberWorkloads.filter((m) => m.saturationState === "underloaded").length;

    return {
      totalActiveTasks,
      overloadedCount,
      optimalCount,
      underloadedCount,
    };
  }, [teamTasks, memberWorkloads]);

  return {
    memberWorkloads,
    teamCapacitySummary,
  };
}
