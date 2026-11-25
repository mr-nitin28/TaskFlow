"use client";

import { useState, useEffect, useMemo } from "react";
import { useData } from "@/context/DataContext";
import {
  computeDeadlineAlerts,
  type AlertNotificationItem,
} from "@/lib/deadlineAlerts";

export type { AlertNotificationItem };

export function useDeadlineAlerts() {
  const { tasks } = useData();
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set());
  const [clockTick, setClockTick] = useState(() => Date.now());

  useEffect(() => {
    // Request Desktop Notification Permission on mount
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    }
    const timer = setInterval(() => setClockTick(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const alerts = useMemo(
    () => computeDeadlineAlerts(tasks, new Date(clockTick), readIds, dismissedIds),
    [tasks, clockTick, readIds, dismissedIds]
  );

  const unreadCount = useMemo(() => alerts.filter((a) => !a.read).length, [alerts]);

  const markAllAsRead = () => {
    setReadIds((prev) => {
      const next = new Set(prev);
      alerts.forEach((a) => next.add(a.id));
      return next;
    });
  };

  const dismissAlert = (id: string) => {
    setDismissedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  return {
    alerts,
    unreadCount,
    markAllAsRead,
    dismissAlert,
  };
}
