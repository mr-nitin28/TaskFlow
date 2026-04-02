"use client";

import { Layers, MoreHorizontal, CheckCircle2, FileText } from "lucide-react";
import { motion } from "framer-motion";

interface StatsGridProps {
  totalTasks: number;
  inProgress: number;
  completed: number;
  totalNotes: number;
}

const CARDS = [
  {
    key: "tasks",
    label: "Total Tasks",
    icon: Layers,
    color: "#0f172a", // Dark gray
  },
  {
    key: "progress",
    label: "In Progress",
    icon: MoreHorizontal,
    color: "#f59e0b", // Yellow/orange
  },
  {
    key: "done",
    label: "Completed",
    icon: CheckCircle2,
    color: "#10b981", // Green
  },
  {
    key: "notes",
    label: "Notes",
    icon: FileText,
    color: "#0f172a", // Dark gray
  },
] as const;

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" as const } },
};

export default function StatsGrid({ totalTasks, inProgress, completed, totalNotes }: StatsGridProps) {
  const values = [
    String(totalTasks).padStart(2, "0"),
    String(inProgress).padStart(2, "0"),
    String(completed).padStart(2, "0"),
    String(totalNotes).padStart(2, "0"),
  ];

  return (
    <motion.div
      className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-8"
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      {CARDS.map((card, i) => {
        const Icon = card.icon;
        const isColoredBg = card.key === "progress" || card.key === "done";
        return (
          <motion.div
            key={card.key}
            variants={cardVariants}
            className="flex flex-col bg-white rounded-[20px] p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.03)] border justify-between border-gray-100 min-h-[140px]"
          >
            <div className="flex justify-between items-start w-full">
              <span className="text-sm font-semibold text-gray-500">
                {card.label}
              </span>
              <div
                className="flex items-center justify-center size-7 rounded-sm"
                style={{ 
                  backgroundColor: isColoredBg ? `${card.color}15` : "transparent",
                  color: card.color 
                }}
              >
                <Icon size={isColoredBg ? 16 : 18} strokeWidth={isColoredBg ? 3 : 2} />
              </div>
            </div>
            
            <div className="text-[40px] font-bold text-gray-900 leading-none tracking-tight">
              {values[i]}
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
