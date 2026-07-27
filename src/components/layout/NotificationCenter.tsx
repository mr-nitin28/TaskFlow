"use client";

import React, { useState, useRef, useEffect } from "react";
import { useDeadlineAlerts } from "@/hooks/useDeadlineAlerts";
import { Bell, AlertTriangle, Clock, CheckCheck, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function NotificationCenter() {
  const { alerts, unreadCount, markAllAsRead, dismissAlert } = useDeadlineAlerts();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      {/* Bell Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex items-center justify-center size-10 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all border border-slate-200/60 focus:outline-none cursor-pointer"
        aria-label="Notification Alerts"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 size-5 rounded-full bg-emerald-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-md ring-2 ring-white animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-2">
                <Bell size={16} className="text-emerald-600" />
                <h4 className="text-sm font-bold text-slate-900">Deadline Alerts</h4>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {unreadCount} new
                  </span>
                )}
              </div>

              {alerts.length > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck size={13} /> Mark all read
                </button>
              )}
            </div>

            {/* Alert List */}
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {alerts.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  <Bell size={26} className="mx-auto mb-2 opacity-30 text-emerald-600" />
                  No active deadline alerts. All tasks are on schedule!
                </div>
              ) : (
                alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-3.5 flex items-start justify-between gap-3 transition-colors ${
                      alert.type === "overdue" ? "bg-rose-50/50 hover:bg-rose-50" : "bg-emerald-50/30 hover:bg-emerald-50/60"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {alert.type === "overdue" ? (
                        <AlertTriangle size={16} className="text-rose-500 shrink-0 mt-0.5" />
                      ) : (
                        <Clock size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {alert.taskTitle}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {alert.type === "overdue" ? (
                            <span className="text-rose-600 font-bold">Overdue</span>
                          ) : (
                            <span className="text-emerald-700 font-bold">Due Soon</span>
                          )}{" "}
                          · {alert.dueDate} {alert.dueTime ? `at ${alert.dueTime}` : ""}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => dismissAlert(alert.id)}
                      className="text-slate-400 hover:text-slate-600 p-1 rounded-md transition-colors cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
