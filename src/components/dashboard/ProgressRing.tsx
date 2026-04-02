"use client";

interface ProgressRingProps {
  completionPct: number;
  done: number;
  total: number;
  inProgress: number;
}

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** SVG progress ring showing task completion rate */
export default function ProgressRing({ completionPct, done, total, inProgress }: ProgressRingProps) {
  if (total === 0) return null;

  const strokeOffset = CIRCUMFERENCE - (completionPct / 100) * CIRCUMFERENCE;

  return (
    <div className="flex items-center gap-5 rounded-2xl border border-border-default bg-surface p-5 mb-6 shadow-sm">
      {/* Ring SVG */}
      <svg className="size-20 shrink-0 -rotate-90" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--color-brand-secondary)" />
            <stop offset="100%" stopColor="var(--color-brand-accent)" />
          </linearGradient>
        </defs>
        {/* Background ring */}
        <circle
          cx="50" cy="50" r={RADIUS}
          fill="none"
          stroke="var(--color-border-default)"
          strokeWidth="7"
        />
        {/* Foreground ring */}
        <circle
          cx="50" cy="50" r={RADIUS}
          fill="none"
          stroke="url(#progressGradient)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={strokeOffset}
          className="transition-[stroke-dashoffset] duration-700 ease-out animate-[ringDraw_1s_ease_both]"
        />
        {/* Percentage text */}
        <text
          x="50" y="50"
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-text-primary text-lg font-extrabold rotate-90 origin-center"
          style={{ fontSize: "22px" }}
        >
          {completionPct}%
        </text>
      </svg>

      {/* Info */}
      <div>
        <div className="text-sm font-bold text-text-primary mb-1">Completion Rate</div>
        <div className="text-xs text-text-muted leading-relaxed">
          {done} of {total} tasks completed · {inProgress} in progress
        </div>
      </div>
    </div>
  );
}
