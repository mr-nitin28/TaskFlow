"use client";

import { Bell } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface NotificationBannerProps {
  overdueCount: number;
  todayCount: number;
}

/** Animated alert banner for overdue / due-today tasks */
export default function NotificationBanner({ overdueCount, todayCount }: NotificationBannerProps) {
  if (overdueCount === 0 && todayCount === 0) return null;

  const isOverdue = overdueCount > 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        layout
        className={`
          relative flex items-center gap-4 rounded-2xl border-[1.5px] p-[18px] mb-5 overflow-hidden
          animate-[scaleIn_0.45s_ease_both]
          before:content-[''] before:absolute before:top-0 before:-left-full before:w-[60%] before:h-full
          before:bg-gradient-to-r before:from-transparent before:via-white/25 before:to-transparent
          before:animate-[shimmer_3s_ease_infinite]
          ${isOverdue
            ? "bg-gradient-to-br from-danger-50 via-danger-100 to-danger-200 border-danger-200"
            : "bg-gradient-to-br from-secondary-50 via-secondary-100/50 to-secondary-100 border-secondary-300"
          }
        `}
      >
        {/* Icon */}
        <div
          className={`
            flex size-11 shrink-0 items-center justify-center rounded-[14px] shadow-lg
            animate-[pulseGlow_2.5s_ease_infinite]
            ${isOverdue
              ? "bg-gradient-to-br from-danger-500 to-danger-600"
              : "bg-gradient-to-br from-secondary-500 to-secondary-600"
            }
          `}
        >
          <Bell size={19} color="#fff" />
        </div>

        {/* Text */}
        <div>
          <div className={`text-[15px] font-extrabold tracking-tight ${isOverdue ? "text-danger-700" : "text-secondary-800"}`}>
            {isOverdue
              ? `You have ${overdueCount} overdue task${overdueCount > 1 ? "s" : ""}!`
              : `You have ${todayCount} task${todayCount > 1 ? "s" : ""} due today.`}
          </div>
          <div className={`text-[13px] mt-0.5 opacity-85 ${isOverdue ? "text-danger-600" : "text-secondary-700"}`}>
            {isOverdue && todayCount > 0
              ? `Plus ${todayCount} due today. Let's get to work!`
              : "Stay on top of your schedule."}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
