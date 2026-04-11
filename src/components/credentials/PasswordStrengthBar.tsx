"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";

interface PasswordStrengthBarProps {
    password: string;
}

interface CriterionResult {
    label: string;
    met: boolean;
}

type StrengthLevel = "empty" | "weak" | "fair" | "good" | "strong";

const STRENGTH_CONFIG: Record<StrengthLevel, { label: string; color: string; bg: string; width: string }> = {
    empty:  { label: "",        color: "text-gray-400",   bg: "bg-gray-200",    width: "0%" },
    weak:   { label: "Weak",    color: "text-red-500",    bg: "bg-red-500",     width: "25%" },
    fair:   { label: "Fair",    color: "text-orange-500", bg: "bg-orange-500",  width: "50%" },
    good:   { label: "Good",    color: "text-yellow-500", bg: "bg-yellow-500",  width: "75%" },
    strong: { label: "Strong",  color: "text-secondary-500",bg: "bg-secondary-500", width: "100%" },
};

function evaluateStrength(password: string): { level: StrengthLevel; criteria: CriterionResult[] } {
    const criteria: CriterionResult[] = [
        { label: "At least 8 characters", met: password.length >= 8 },
        { label: "Uppercase letter", met: /[A-Z]/.test(password) },
        { label: "Lowercase letter", met: /[a-z]/.test(password) },
        { label: "Number", met: /[0-9]/.test(password) },
        { label: "Special character", met: /[^A-Za-z0-9]/.test(password) },
    ];

    if (!password) return { level: "empty", criteria };

    const metCount = criteria.filter((c) => c.met).length;

    let level: StrengthLevel = "weak";
    if (metCount >= 5) level = "strong";
    else if (metCount >= 4) level = "good";
    else if (metCount >= 3) level = "fair";

    return { level, criteria };
}

export default function PasswordStrengthBar({ password }: PasswordStrengthBarProps) {
    const { level, criteria } = useMemo(() => evaluateStrength(password), [password]);
    const config = STRENGTH_CONFIG[level];

    if (!password) return null;

    return (
        <div className="space-y-2.5 pt-1">
            {/* Progress Bar */}
            <div className="flex items-center gap-3">
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div
                        className={`h-full rounded-full ${config.bg}`}
                        initial={{ width: "0%" }}
                        animate={{ width: config.width }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                </div>
                <span className={`text-xs font-semibold ${config.color} min-w-[44px] text-right`}>
                    {config.label}
                </span>
            </div>

            {/* Criteria Grid */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                {criteria.map((c) => (
                    <div key={c.label} className="flex items-center gap-1.5">
                        {c.met ? (
                            <Check className="w-3 h-3 text-secondary-500" />
                        ) : (
                            <X className="w-3 h-3 text-gray-300" />
                        )}
                        <span className={`text-[11px] ${c.met ? "text-secondary-600" : "text-gray-400"}`}>
                            {c.label}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}
