"use client";

import { useState, useEffect, useMemo } from "react";
import { useData } from "@/context/DataContext";
import { Task } from "@/types";
import { isBefore, isAfter, startOfDay, addHours } from "date-fns";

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

export function useDeadlineAlerts() {
  const { tasks } = useData();
  const [alerts, setAlerts] = useState<AlertNotificationItem[]>([]);

  useEffect(() => {
    // Request Desktop Notification Permission on mount
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    }
  }, []);

  useEffect(() => {
    const now = new Date();
    const today = startOfDay(now);
    const in24Hours = addHours(now, 24);

    const activeTasks = tasks.filter((t) => t.status !== "done" && t.dueDate);
    const newAlerts: AlertNotificationItem[] = [];

    activeTasks.forEach((task) => {
      if (!task.dueDate) return;
      const taskDueDateStr = `${task.dueDate}T${task.dueTime || "23:59:59"}`;
      const taskDueDate = new Date(taskDueDateStr);

      if (isBefore(taskDueDate, now)) {
        newAlerts.push({
          id: `alert_overdue_${task.id}`,
          taskId: task.id,
          taskTitle: task.title,
          type: "overdue",
          dueDate: task.dueDate,
          dueTime: task.dueTime,
          priority: task.priority,
          read: false,
          createdAt: new Date(),
        });
      } else if (isAfter(taskDueDate, now) && isBefore(taskDueDate, in24Hours)) {
        newAlerts.push({
          id: `alert_duesoon_${task.id}`,
          taskId: task.id,
          taskTitle: task.title,
          type: "due_soon",
          dueDate: task.dueDate,
          dueTime: task.dueTime,
          priority: task.priority,
          read: false,
          createdAt: new Date(),
        });
      }
    });

    setAlerts(newAlerts);
  }, [tasks]);

  const unreadCount = useMemo(() => alerts.filter((a) => !a.read).length, [alerts]);

  const markAllAsRead = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  };

  const dismissAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  return {
    alerts,
    unreadCount,
    markAllAsRead,
    dismissAlert,
  };
}
