"use client";

import React, { useState, useRef, useEffect } from "react";
import { Bell, AlertTriangle, Clock, CheckCircle2 } from "lucide-react";
import { useDeadlineAlerts } from "@/hooks/useDeadlineAlerts";

export default function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { alerts, unreadCount, markAllAsRead, dismissAlert } = useDeadlineAlerts();

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      {/* Bell Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-2xl text-[#5D1C6A] hover:bg-[#FFF1D3]/60 transition-colors cursor-pointer ${
          isOpen ? "bg-[#FFF1D3] text-[#5D1C6A]" : ""
        }`}
        title="Workspace Deadline Alerts"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#CA5995] text-white font-extrabold text-[10px] flex items-center justify-center animate-pulse shadow-2xs">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Notifications Popover Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-border-default rounded-3xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 bg-surface-sunken border-b border-border-default">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-xl bg-plum-50 text-[#5D1C6A]">
                <Bell size={15} />
              </div>
              <h3 className="text-xs font-extrabold text-[#2D0A35] uppercase tracking-wider">
                Deadline & Overdue Alerts ({alerts.length})
              </h3>
            </div>
            {alerts.length > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-[11px] font-bold text-[#CA5995] hover:text-[#B23B7C] transition-colors cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* Alert List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 p-2">
            {alerts.length === 0 ? (
              <div className="py-8 text-center text-xs font-medium text-slate-400 flex flex-col items-center justify-center gap-2">
                <CheckCircle2 size={24} className="text-emerald-500" />
                <span>No urgent deadline alerts. You&apos;re all caught up!</span>
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  onClick={() => dismissAlert(alert.id)}
                  className={`p-3 rounded-2xl transition-colors cursor-pointer flex items-start gap-3 my-1 ${
                    alert.read ? "bg-white opacity-70" : "bg-[#FFF1D3]/30 border border-cream-300"
                  }`}
                >
                  <div
                    className={`p-2 rounded-xl shrink-0 ${
                      alert.type === "overdue"
                        ? "bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {alert.type === "overdue" ? <AlertTriangle size={15} /> : <Clock size={15} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-extrabold text-xs text-[#2D0A35] truncate">
                        {alert.taskTitle}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 capitalize">
                        {alert.type === "overdue" ? "Overdue" : "Due Soon"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 font-medium mt-0.5 line-clamp-2">
                      Due on {alert.dueDate} {alert.dueTime ? `at ${alert.dueTime}` : ""}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
