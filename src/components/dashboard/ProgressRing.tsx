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
    <div className="flex items-center gap-5 rounded-3xl border border-border-default bg-white p-6 mb-8 shadow-xs">
      {/* Ring SVG */}
      <svg className="size-20 shrink-0 -rotate-90" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="plumProgressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5D1C6A" />
            <stop offset="100%" stopColor="#CA5995" />
          </linearGradient>
        </defs>
        {/* Background ring */}
        <circle
          cx="50" cy="50" r={RADIUS}
          fill="none"
          stroke="#FAF6EE"
          strokeWidth="7"
        />
        {/* Foreground ring */}
        <circle
          cx="50" cy="50" r={RADIUS}
          fill="none"
          stroke="url(#plumProgressGradient)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={strokeOffset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
        {/* Percentage text */}
        <text
          x="50" y="50"
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-[#2D0A35] text-lg font-black rotate-90 origin-center"
          style={{ fontSize: "20px" }}
        >
          {completionPct}%
        </text>
      </svg>

      {/* Info */}
      <div>
        <div className="text-sm font-extrabold text-[#2D0A35]">Overall Task Completion</div>
        <p className="text-xs text-text-secondary font-semibold mt-0.5">
          {done} of {total} tasks completed ({inProgress} currently in progress)
        </p>
      </div>
    </div>
  );
}
