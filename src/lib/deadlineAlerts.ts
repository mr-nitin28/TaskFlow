import { isBefore, isAfter, addHours } from "date-fns";
import type { Task } from "../types/index.ts";

export interface AlertNotificationItem {
  id: string;
  taskId: string;
  taskTitle: string;
  type: "overdue" | "due_soon";
  dueDate: string;
  dueTime?: string;
  priority: "low" | "medium" | "high";
  read: boolean;
  createdAt: Date;
}

/**
 * Computes overdue and upcoming (within 24 hours) task alerts cleanly,
 * skipping completed tasks, invalid dates, and dismissed alert IDs.
 */
export function computeDeadlineAlerts(
  tasks: Task[],
  now: Date,
  readIds: Set<string> = new Set(),
  dismissedIds: Set<string> = new Set()
): AlertNotificationItem[] {
  const in24Hours = addHours(now, 24);
  const activeTasks = tasks.filter((t) => t.status !== "done" && Boolean(t.dueDate));
  const list: AlertNotificationItem[] = [];

  for (const task of activeTasks) {
    if (!task.dueDate) continue;
    const taskDueDateStr = `${task.dueDate}T${task.dueTime || "23:59:59"}`;
    const taskDueDate = new Date(taskDueDateStr);
    if (Number.isNaN(taskDueDate.getTime())) continue;

    if (isBefore(taskDueDate, now)) {
      const id = `alert_overdue_${task.id}`;
      if (dismissedIds.has(id)) continue;
      list.push({
        id,
        taskId: task.id,
        taskTitle: task.title,
        type: "overdue",
        dueDate: task.dueDate,
        dueTime: task.dueTime,
        priority: task.priority,
        read: readIds.has(id),
        createdAt: now,
      });
    } else if (isAfter(taskDueDate, now) && isBefore(taskDueDate, in24Hours)) {
      const id = `alert_duesoon_${task.id}`;
      if (dismissedIds.has(id)) continue;
      list.push({
        id,
        taskId: task.id,
        taskTitle: task.title,
        type: "due_soon",
        dueDate: task.dueDate,
        dueTime: task.dueTime,
        priority: task.priority,
        read: readIds.has(id),
        createdAt: now,
      });
    }
  }

  return list;
}
