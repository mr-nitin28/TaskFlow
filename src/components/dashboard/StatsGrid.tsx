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
    color: "#5D1C6A",
    bg: "bg-plum-50",
  },
  {
    key: "progress",
    label: "In Progress",
    icon: MoreHorizontal,
    color: "#CA5995",
    bg: "bg-[#FDF2F8]",
  },
  {
    key: "done",
    label: "Completed",
    icon: CheckCircle2,
    color: "#FFB090",
    bg: "bg-[#FFF6F0]",
  },
  {
    key: "notes",
    label: "Saved Notes",
    icon: FileText,
    color: "#5D1C6A",
    bg: "bg-[#FFF1D3]/60",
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
        return (
          <motion.div
            key={card.key}
            variants={cardVariants}
            className="bg-white rounded-3xl border border-border-default p-6 shadow-xs hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-extrabold text-text-secondary uppercase tracking-wider">
                {card.label}
              </span>
              <div className={`p-2.5 rounded-2xl ${card.bg}`} style={{ color: card.color }}>
                <Icon size={18} />
              </div>
            </div>
            <div className="text-3xl font-black text-[#2D0A35] tracking-tight">
              {values[i]}
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
