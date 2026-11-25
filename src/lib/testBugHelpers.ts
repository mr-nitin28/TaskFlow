import type {
  TestCase,
  TestRun,
  TestPriority,
  TestSeverity,
  TestRunOutcome,
  BugReport,
  BugSeverity,
  BugPriority,
  BugResolutionStatus,
} from "../types/index.ts";

// ── Display ID Formatting ─────────────────────────────
export function formatDisplayId(prefix: "TC" | "BUG" | "RSK", num: number): string {
  return `${prefix}-${String(num).padStart(3, "0")}`;
}

export function getNextDisplayId(prefix: "TC" | "BUG" | "RSK", existingIds: string[]): string {
  let maxNum = 0;
  const regex = new RegExp(`^${prefix}-(\\d+)$`, "i");
  for (const id of existingIds) {
    const match = id.match(regex);
    if (match && match[1]) {
      const n = parseInt(match[1], 10);
      if (!isNaN(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return formatDisplayId(prefix, maxNum + 1);
}

// ── Test Priority & Severity Configs ──────────────────
export const TEST_PRIORITY_CONFIG: Record<TestPriority, { label: string; color: string; bg: string; border: string }> = {
  low: { label: "Low", color: "#5D1C6A", bg: "#F9F0FB", border: "#E6B5EE" },
  medium: { label: "Medium", color: "#CA5995", bg: "#FDF2F8", border: "#FBCFE8" },
  high: { label: "High", color: "#E11D48", bg: "#FFF1F2", border: "#FECDD3" },
};

export const TEST_SEVERITY_CONFIG: Record<TestSeverity, { label: string; color: string; bg: string; border: string }> = {
  low: { label: "Low", color: "#16A34A", bg: "#DCFCE7", border: "#86EFAC" },
  medium: { label: "Medium", color: "#D97706", bg: "#FEF3C7", border: "#FCD34D" },
  high: { label: "High", color: "#EA580C", bg: "#FFEDD5", border: "#FDBA74" },
  critical: { label: "Critical", color: "#DC2626", bg: "#FEE2E2", border: "#FCA5A5" },
};

// ── Test Run Outcome Configs ──────────────────────────
export const TEST_RUN_OUTCOME_CONFIG: Record<
  TestRunOutcome | "untested",
  { label: string; color: string; bg: string; border: string; dotColor: string }
> = {
  untested: { label: "Untested", color: "#64748B", bg: "#F1F5F9", border: "#CBD5E1", dotColor: "#94A3B8" },
  passed: { label: "Passed", color: "#16A34A", bg: "#DCFCE7", border: "#86EFAC", dotColor: "#22C55E" },
  failed: { label: "Failed", color: "#DC2626", bg: "#FEE2E2", border: "#FCA5A5", dotColor: "#EF4444" },
  blocked: { label: "Blocked", color: "#D97706", bg: "#FEF3C7", border: "#FCD34D", dotColor: "#F59E0B" },
};

// ── Bug Severity & Priority Configs ───────────────────
export const BUG_SEVERITY_CONFIG: Record<BugSeverity, { label: string; color: string; bg: string; border: string }> = {
  low: { label: "Low", color: "#16A34A", bg: "#DCFCE7", border: "#86EFAC" },
  medium: { label: "Medium", color: "#D97706", bg: "#FEF3C7", border: "#FCD34D" },
  high: { label: "High", color: "#EA580C", bg: "#FFEDD5", border: "#FDBA74" },
  critical: { label: "Critical", color: "#DC2626", bg: "#FEE2E2", border: "#FCA5A5" },
};

export const BUG_PRIORITY_CONFIG: Record<BugPriority, { label: string; color: string; bg: string; border: string }> = {
  low: { label: "Low", color: "#5D1C6A", bg: "#F9F0FB", border: "#E6B5EE" },
  medium: { label: "Medium", color: "#CA5995", bg: "#FDF2F8", border: "#FBCFE8" },
  high: { label: "High", color: "#E11D48", bg: "#FFF1F2", border: "#FECDD3" },
};

// ── Bug Resolution Status Configs ─────────────────────
export const BUG_RESOLUTION_CONFIG: Record<
  BugResolutionStatus,
  { label: string; color: string; bg: string; border: string }
> = {
  open: { label: "Open", color: "#DC2626", bg: "#FEE2E2", border: "#FCA5A5" },
  in_progress: { label: "In Progress", color: "#762291", bg: "#F3DCF7", border: "#D386E2" },
  ready_to_verify: { label: "Ready to Verify", color: "#0284C7", bg: "#E0F2FE", border: "#7DD3FC" },
  closed: { label: "Closed", color: "#16A34A", bg: "#DCFCE7", border: "#86EFAC" },
  reopened: { label: "Reopened", color: "#EA580C", bg: "#FFEDD5", border: "#FDBA74" },
};

/**
 * Gets the latest test run for a test case within an optional release filter.
 */
export function getLatestTestRun(
  testCaseId: string,
  runs: TestRun[],
  releaseFilter?: string
): TestRun | null {
  const caseRuns = runs.filter((r) => {
    if (r.testCaseId !== testCaseId) return false;
    if (releaseFilter && releaseFilter !== "all" && r.releaseVersion !== releaseFilter) {
      return false;
    }
    return true;
  });

  if (caseRuns.length === 0) return null;

  return caseRuns.reduce((latest, current) => {
    const curTime = new Date(current.executedAt).getTime();
    const latTime = new Date(latest.executedAt).getTime();
    if (curTime !== latTime) {
      return curTime > latTime ? current : latest;
    }
    const curCreated = new Date(current.createdAt).getTime();
    const latCreated = new Date(latest.createdAt).getTime();
    return curCreated >= latCreated ? current : latest;
  }, caseRuns[0]);
}

export interface TestCoverageMetrics {
  totalCases: number;
  activeCases: number;
  archivedCases: number;
  passed: number;
  failed: number;
  blocked: number;
  untested: number;
  executedCount: number;
  passRate: number;
  linkedOpenBugCount: number;
}

/**
 * Computes suite pass coverage and outcome breakdown for active test cases.
 */
export function calculateTestCoverageMetrics(
  cases: TestCase[],
  runs: TestRun[],
  bugs: BugReport[],
  releaseFilter?: string
): TestCoverageMetrics {
  const activeCases = cases.filter((tc) => tc.status !== "archived");
  const archivedCases = cases.length - activeCases.length;

  let passed = 0;
  let failed = 0;
  let blocked = 0;
  let untested = 0;

  const activeCaseIds = new Set(activeCases.map((c) => c.id));
  const caseMapRunBugIds = new Set<string>();

  for (const tc of activeCases) {
    const latest = getLatestTestRun(tc.id, runs, releaseFilter);
    if (!latest) {
      untested++;
      continue;
    }
    if (latest.outcome === "passed") passed++;
    else if (latest.outcome === "failed") failed++;
    else if (latest.outcome === "blocked") blocked++;

    for (const bid of latest.linkedBugIds || []) {
      caseMapRunBugIds.add(bid);
    }
  }

  const executedCount = passed + failed + blocked;
  const passRate = executedCount > 0 ? Math.round((passed / executedCount) * 100) : 0;

  const linkedOpenBugCount = bugs.filter(
    (b) =>
      b.resolutionStatus !== "closed" &&
      ((b.linkedTestId && activeCaseIds.has(b.linkedTestId)) || caseMapRunBugIds.has(b.displayId))
  ).length;

  return {
    totalCases: cases.length,
    activeCases: activeCases.length,
    archivedCases,
    passed,
    failed,
    blocked,
    untested,
    executedCount,
    passRate,
    linkedOpenBugCount,
  };
}

export interface BugPipelineMetrics {
  total: number;
  byStage: Record<BugResolutionStatus, number>;
  activeOpenTotal: number;
  criticalHighOpen: number;
  proofCount: number;
  linkedTaskCount: number;
  proofCoveragePct: number;
}

/**
 * Computes stage distribution, critical/high exposure, and proof coverage across bug reports.
 */
export function calculateBugPipelineMetrics(bugs: BugReport[]): BugPipelineMetrics {
  const byStage: Record<BugResolutionStatus, number> = {
    open: 0,
    in_progress: 0,
    ready_to_verify: 0,
    reopened: 0,
    closed: 0,
  };

  let criticalHighOpen = 0;
  let proofCount = 0;
  let linkedTaskCount = 0;

  for (const b of bugs) {
    if (byStage[b.resolutionStatus] !== undefined) {
      byStage[b.resolutionStatus]++;
    }
    if (b.resolutionStatus !== "closed" && (b.severity === "critical" || b.severity === "high")) {
      criticalHighOpen++;
    }
    if (b.proofType !== "none" && Boolean(b.proofContent?.trim())) {
      proofCount++;
    }
    if (b.linkedTaskId) {
      linkedTaskCount++;
    }
  }

  const total = bugs.length;
  const activeOpenTotal = total - byStage.closed;
  const proofCoveragePct = total > 0 ? Math.round((proofCount / total) * 100) : 0;

  return {
    total,
    byStage,
    activeOpenTotal,
    criticalHighOpen,
    proofCount,
    linkedTaskCount,
    proofCoveragePct,
  };
}
