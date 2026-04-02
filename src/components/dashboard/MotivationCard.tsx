"use client";

import { Lightbulb } from "lucide-react";
import { motion } from "framer-motion";

interface MotivationCardProps {
  text: string;
  author: string;
}

/** Animated daily motivational quote card */
export default function MotivationCard({ text, author }: MotivationCardProps) {
  return (
    <motion.div
      className="flex items-start gap-4 rounded-2xl border border-border-default bg-gradient-to-r from-tertiary-50 to-secondary-50 p-5 mt-6"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.65, duration: 0.5 }}
    >
      <div
        className="flex size-10 shrink-0 items-center justify-center rounded-xl shadow-md"
        style={{ background: "linear-gradient(135deg, var(--color-brand-tertiary), var(--color-tertiary-600))" }}
      >
        <Lightbulb size={20} color="#fff" />
      </div>
      <div className="text-sm text-text-secondary leading-relaxed">
        <strong className="text-text-primary">&ldquo;{text}&rdquo;</strong>
        <span className="block mt-1 text-xs opacity-75">— {author}</span>
      </div>
    </motion.div>
  );
}
