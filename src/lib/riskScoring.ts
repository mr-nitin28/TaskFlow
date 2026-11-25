import type { RiskItem, RiskLevel } from "../types/index.ts";

/**
 * Shared scoring calculation for risk management.
 * score = likelihood * impact (1 to 25)
 */
export function calculateRiskScore(likelihood: number, impact: number): number {
  return likelihood * impact;
}

/**
 * Determine risk level from numeric score:
 * - Low: 1–5
 * - Medium: 6–12
 * - High: 13–19
 * - Critical: 20–25
 */
export function getRiskLevel(score: number): RiskLevel {
  if (score >= 20) return "critical";
  if (score >= 13) return "high";
  if (score >= 6) return "medium";
  return "low";
}

export interface RiskLevelConfig {
  label: string;
  range: string;
  color: string;
  textColor: string;
  bg: string;
  border: string;
  hoverBg: string;
}

export const RISK_LEVEL_CONFIG: Record<RiskLevel, RiskLevelConfig> = {
  low: {
    label: "Low",
    range: "1–5",
    color: "#16A34A",
    textColor: "#15803D",
    bg: "#DCFCE7",
    border: "#86EFAC",
    hoverBg: "#BBF7D0",
  },
  medium: {
    label: "Medium",
    range: "6–12",
    color: "#D97706",
    textColor: "#B45309",
    bg: "#FEF3C7",
    border: "#FCD34D",
    hoverBg: "#FDE68A",
  },
  high: {
    label: "High",
    range: "13–19",
    color: "#EA580C",
    textColor: "#C2410C",
    bg: "#FFEDD5",
    border: "#FDBA74",
    hoverBg: "#FED7AA",
  },
  critical: {
    label: "Critical",
    range: "20–25",
    color: "#DC2626",
    textColor: "#B91C1C",
    bg: "#FEE2E2",
    border: "#FCA5A5",
    hoverBg: "#FECACA",
  },
};

export interface RiskSummaryMetrics {
  totalRisks: number;
  highCritical: number;
  lowMedium: number;
  averageScore: number;
  formattedAverage: string;
}

/**
 * Computes summary metrics across open risks in the project.
 */
export function calculateRiskSummary(risks: RiskItem[]): RiskSummaryMetrics {
  const openRisks = risks.filter((r) => r.status === "open" || r.status === "reopened");
  const totalRisks = openRisks.length;

  if (totalRisks === 0) {
    return {
      totalRisks: 0,
      highCritical: 0,
      lowMedium: 0,
      averageScore: 0,
      formattedAverage: "0.0",
    };
  }

  let highCritical = 0;
  let lowMedium = 0;
  let scoreSum = 0;

  for (const r of openRisks) {
    const score = r.score;
    const level = r.level;
    scoreSum += score;
    if (level === "critical" || level === "high") {
      highCritical++;
    } else {
      lowMedium++;
    }
  }

  const averageScore = scoreSum / totalRisks;
  return {
    totalRisks,
    highCritical,
    lowMedium,
    averageScore,
    formattedAverage: averageScore.toFixed(1),
  };
}

/**
 * Checks whether an open or reopened risk has an overdue review date compared to today (YYYY-MM-DD).
 */
export function isRiskReviewOverdue(risk: RiskItem, referenceDate?: Date): boolean {
  if (risk.status === "closed" || !risk.reviewDate) return false;
  const now = referenceDate || new Date();
  const todayStr = now.toISOString().split("T")[0];
  return risk.reviewDate < todayStr;
}

export interface ExtendedRiskSummary extends RiskSummaryMetrics {
  overdueReviewCount: number;
  linkedMitigationCount: number;
  overallTier: RiskLevel;
}

/**
 * Extended governance summary for the standalone Risk Desk console.
 */
export function calculateExtendedRiskSummary(
  risks: RiskItem[],
  referenceDate?: Date
): ExtendedRiskSummary {
  const base = calculateRiskSummary(risks);
  const openRisks = risks.filter((r) => r.status === "open" || r.status === "reopened");

  let overdueReviewCount = 0;
  let linkedMitigationCount = 0;

  for (const r of openRisks) {
    if (isRiskReviewOverdue(r, referenceDate)) {
      overdueReviewCount++;
    }
    if (r.linkedBugId || r.linkedTaskId) {
      linkedMitigationCount++;
    }
  }

  const roundedAvg = Math.round(base.averageScore);
  const overallTier: RiskLevel =
    openRisks.length === 0 ? "low" : getRiskLevel(Math.max(1, roundedAvg));

  return {
    ...base,
    overdueReviewCount,
    linkedMitigationCount,
    overallTier,
  };
}

/**
 * Escapes CSV field value and neutralizes spreadsheet formula injection.
 * If text starts with =, +, -, @, \t, or \r, prepend a single quote '.
 */
export function escapeCsvField(val: unknown): string {
  if (val === null || val === undefined) return '""';
  let s = String(val);
  // Formula injection defense for spreadsheet programs
  if (/^[=+\-@\t\r]/.test(s)) {
    s = "'" + s;
  }
  // Escape double quotes
  s = s.replace(/"/g, '""');
  return `"${s}"`;
}

/**
 * Generates CSV content for a list of risk items.
 */
export function generateRiskRegisterCsv(risks: RiskItem[], projectName: string): string {
  const headers = [
    "ID",
    "Asset Name",
    "Threat Description",
    "Likelihood (L)",
    "Impact (I)",
    "Score",
    "Level",
    "Mitigation Action",
    "Owner",
    "Review Date",
    "Status",
  ];

  const rows = risks.map((r) => [
    escapeCsvField(r.displayId),
    escapeCsvField(r.assetName),
    escapeCsvField(r.threatDescription),
    escapeCsvField(r.likelihood),
    escapeCsvField(r.impact),
    escapeCsvField(r.score),
    escapeCsvField(r.level.toUpperCase()),
    escapeCsvField(r.mitigation),
    escapeCsvField(r.ownerName || "Unassigned"),
    escapeCsvField(r.reviewDate || "N/A"),
    escapeCsvField(r.status.toUpperCase()),
  ]);

  return [
    `# Project: ${projectName} - Risk Register Export`,
    headers.join(","),
    ...rows.map((row) => row.join(",")),
  ].join("\r\n");
}
