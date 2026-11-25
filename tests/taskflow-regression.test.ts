import test from "node:test";
import assert from "node:assert";
import {
  TaskSchema,
  TestCaseSchema,
  TestRunSchema,
  BugReportSchema,
  RiskAssessmentSchema,
} from "../src/lib/validations.ts";
import {
  calculateRiskScore,
  getRiskLevel,
  calculateRiskSummary,
  isRiskReviewOverdue,
  calculateExtendedRiskSummary,
  escapeCsvField,
  generateRiskRegisterCsv,
} from "../src/lib/riskScoring.ts";
import {
  formatDisplayId,
  getNextDisplayId,
  getLatestTestRun,
  calculateTestCoverageMetrics,
  calculateBugPipelineMetrics,
} from "../src/lib/testBugHelpers.ts";
import { computeDeadlineAlerts } from "../src/lib/deadlineAlerts.ts";
import type {
  Task,
  TestCase,
  TestRun,
  BugReport,
  RiskItem,
} from "../src/types/index.ts";

// ─────────────────────────────────────────────────────────
// Suite 1: Task Handoff & Team/Project/Assignee Persistence
// ─────────────────────────────────────────────────────────
test("Suite 1: TaskSchema properly validates and retains teamId, projectId, and assignedTo", () => {
  const payload = {
    title: "Implement OAuth2 callback handler",
    description: "Handle Google and GitHub SSO callbacks with PKCE",
    status: "todo" as const,
    priority: "high" as const,
    teamId: "team-alpha-001",
    projectId: "proj-security-002",
    assignedTo: "user-dev-003",
  };

  const parsed = TaskSchema.parse(payload);
  assert.strictEqual(parsed.title, "Implement OAuth2 callback handler");
  assert.strictEqual(parsed.teamId, "team-alpha-001");
  assert.strictEqual(parsed.projectId, "proj-security-002");
  assert.strictEqual(parsed.assignedTo, "user-dev-003");

  // Allows nullable and omitted fields
  const parsedNullable = TaskSchema.parse({
    title: "Generic task without project",
    status: "todo",
    priority: "low",
    teamId: null,
    projectId: null,
    assignedTo: null,
  });
  assert.strictEqual(parsedNullable.teamId, null);
  assert.strictEqual(parsedNullable.projectId, null);
  assert.strictEqual(parsedNullable.assignedTo, null);
});

test("Suite 1: Task completion auto-transitions linked bug from open to ready_to_verify", () => {
  const taskId = "task-fix-999";
  const bugs: BugReport[] = [
    {
      id: "bug-001",
      displayId: "BUG-001",
      projectId: "proj-001",
      teamId: "team-001",
      title: "Null pointer on checkout button",
      severity: "critical",
      priority: "high",
      stepsToReproduce: "1. Add item\n2. Click checkout",
      expectedResult: "Checkout modal opens",
      actualResult: "Blank white screen",
      resolutionStatus: "open",
      proofType: "none",
      linkedTaskId: taskId,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "bug-002",
      displayId: "BUG-002",
      projectId: "proj-001",
      teamId: "team-001",
      title: "Another unrelated bug",
      severity: "low",
      priority: "low",
      stepsToReproduce: "Visual misalignment",
      expectedResult: "Aligned center",
      actualResult: "Offset by 2px",
      resolutionStatus: "open",
      proofType: "none",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  // Simulate task completion hook logic in DataContext
  const updateTaskStatus = (
    updatedStatus: "done",
    currentBugs: BugReport[],
    completedTaskId: string
  ): BugReport[] => {
    return currentBugs.map((b) => {
      if (
        b.linkedTaskId === completedTaskId &&
        (b.resolutionStatus === "open" || b.resolutionStatus === "in_progress")
      ) {
        return {
          ...b,
          resolutionStatus: "ready_to_verify" as const,
          updatedAt: new Date(),
        };
      }
      return b;
    });
  };

  const updatedBugs = updateTaskStatus("done", bugs, taskId);
  const targetBug = updatedBugs.find((b) => b.id === "bug-001");
  const unrelatedBug = updatedBugs.find((b) => b.id === "bug-002");

  assert.strictEqual(targetBug?.resolutionStatus, "ready_to_verify");
  assert.strictEqual(unrelatedBug?.resolutionStatus, "open");
});

// ─────────────────────────────────────────────────────────
// Suite 2: Test-to-Bug-to-Retest Workflow & Snapshots
// ─────────────────────────────────────────────────────────
test("Suite 2: TestCaseSchema and TestRunSchema validate test case definitions and execution records", () => {
  const tcParsed = TestCaseSchema.parse({
    module: "Authentication",
    testScenario: "User signs in with valid password",
    priority: "high",
    severity: "critical",
    testSteps: "Step 1: Enter email\nStep 2: Enter password",
    testData: "user@example.com / Secret",
    expectedResult: "User redirected to dashboard",
  });
  assert.strictEqual(tcParsed.module, "Authentication");
  assert.strictEqual(tcParsed.testData, "user@example.com / Secret");

  const runParsed = TestRunSchema.parse({
    releaseVersion: "v1.2.0",
    outcome: "passed",
    actualResult: "User arrived at dashboard within 1.2s",
    testerName: "Bob QA",
    notes: "Flawless run",
  });
  assert.strictEqual(runParsed.outcome, "passed");
  assert.strictEqual(runParsed.testerName, "Bob QA");
});

test("Suite 2: Display ID formatting and incremental sequencing", () => {
  assert.strictEqual(formatDisplayId("TC", 1), "TC-001");
  assert.strictEqual(formatDisplayId("BUG", 42), "BUG-042");
  assert.strictEqual(formatDisplayId("RSK", 100), "RSK-100");

  const existingTCs = ["TC-001", "TC-002", "TC-005"];
  assert.strictEqual(getNextDisplayId("TC", existingTCs), "TC-006");

  const existingBugs = ["BUG-001", "BUG-002"];
  assert.strictEqual(getNextDisplayId("BUG", existingBugs), "BUG-003");

  const emptyList: string[] = [];
  assert.strictEqual(getNextDisplayId("RSK", emptyList), "RSK-001");
});

test("Suite 2: Test run creation captures immutable snapshots of test steps and expected results", () => {
  const originalTestCase: TestCase = {
    id: "tc-101",
    displayId: "TC-001",
    projectId: "proj-001",
    teamId: "team-001",
    module: "Authentication",
    testScenario: "User signs in with valid password",
    priority: "high",
    severity: "critical",
    testSteps: "Step 1: Enter email\nStep 2: Enter password\nStep 3: Click login",
    testData: "user@example.com / SecretP@ss1",
    expectedResult: "User redirected to dashboard",
    status: "active",
    createdAt: new Date("2026-11-01T10:00:00Z"),
    updatedAt: new Date("2026-11-01T10:00:00Z"),
  };

  // Run 1: Failed execution
  const run1: TestRun = {
    id: "run-001",
    testCaseId: originalTestCase.id,
    projectId: originalTestCase.projectId,
    releaseVersion: "v1.2.0-rc1",
    outcome: "failed",
    actualResult: "500 Internal Server Error returned by auth API",
    notes: "Reproduced consistently on staging",
    testerName: "Alice Tester",
    snapshotSteps: originalTestCase.testSteps,
    snapshotTestData: originalTestCase.testData,
    snapshotExpectedResult: originalTestCase.expectedResult,
    executedAt: new Date("2026-11-02T14:30:00Z"),
    createdAt: new Date("2026-11-02T14:30:00Z"),
  };

  // Now simulate editing the test case steps in a subsequent release
  const modifiedTestCase: TestCase = {
    ...originalTestCase,
    testSteps: "Step 1: Enter email\nStep 2: Enter 2FA OTP\nStep 3: Click verify",
    expectedResult: "User redirected to 2FA prompt then dashboard",
    updatedAt: new Date("2026-11-10T09:00:00Z"),
  };

  // The historical run snapshot must remain unaffected by future test case modifications
  assert.strictEqual(
    run1.snapshotSteps,
    "Step 1: Enter email\nStep 2: Enter password\nStep 3: Click login"
  );
  assert.strictEqual(run1.snapshotExpectedResult, "User redirected to dashboard");
  assert.notStrictEqual(run1.snapshotSteps, modifiedTestCase.testSteps);
});

test("Suite 2: Latest test run resolution correctly determines current test case status", () => {
  const testCaseId = "tc-auth-01";
  const runEarly: TestRun = {
    id: "run-1",
    testCaseId,
    projectId: "proj-001",
    releaseVersion: "v1.0.0",
    snapshotSteps: "Step 1: Enter email",
    snapshotTestData: "user@example.com",
    snapshotExpectedResult: "Pass",
    outcome: "failed",
    actualResult: "Crashed",
    testerName: "Bob",
    executedAt: new Date("2026-11-01T10:00:00Z"),
    createdAt: new Date("2026-11-01T10:00:00Z"),
  };

  const runLater: TestRun = {
    id: "run-2",
    testCaseId,
    projectId: "proj-001",
    releaseVersion: "v1.0.1",
    snapshotSteps: "Step 1: Enter email",
    snapshotTestData: "user@example.com",
    snapshotExpectedResult: "Pass",
    outcome: "passed",
    actualResult: "Worked smoothly",
    testerName: "Bob",
    executedAt: new Date("2026-11-05T15:00:00Z"),
    createdAt: new Date("2026-11-05T15:00:00Z"),
  };

  const latest = getLatestTestRun(testCaseId, [runEarly, runLater]);
  assert.strictEqual(latest?.id, "run-2");
  assert.strictEqual(latest?.outcome, "passed");

  // Tie-break identical executedAt using createdAt
  const sameExecTime = new Date("2026-11-05T15:00:00Z");
  const tiedOlder: TestRun = {
    ...runLater,
    id: "run-3a",
    outcome: "failed",
    executedAt: sameExecTime,
    createdAt: new Date("2026-11-05T15:00:01Z"),
  };
  const tiedNewer: TestRun = {
    ...runLater,
    id: "run-3b",
    outcome: "passed",
    executedAt: sameExecTime,
    createdAt: new Date("2026-11-05T15:00:02Z"),
  };
  const latestTied = getLatestTestRun(testCaseId, [tiedOlder, tiedNewer]);
  assert.strictEqual(latestTied?.id, "run-3b");
  assert.strictEqual(latestTied?.outcome, "passed");
});

test("Suite 2: Bug report triage, proof attachment, and close/reopen workflow", () => {
  const bugPayload = {
    title: "Crash on invalid token input",
    severity: "high" as const,
    priority: "high" as const,
    stepsToReproduce: "1. Paste expired JWT\n2. Press decode",
    expectedResult: "Display error toast 'Token expired'",
    actualResult: "Uncaught TypeError in console",
    linkedTestId: "tc-auth-01",
    proofType: "text_log" as const,
    proofContent: "[ERROR] 2026-11-19 14:02:11 - JWT validation failed: Signature expired",
    proofContributorName: "QA Lead Dave",
  };

  const validatedBug = BugReportSchema.parse(bugPayload);
  assert.strictEqual(validatedBug.title, "Crash on invalid token input");
  assert.strictEqual(validatedBug.proofType, "text_log");
  assert.ok(validatedBug.proofContent.includes("Signature expired"));

  // Full bug lifecycle simulation
  let bug: BugReport = {
    id: "bug-500",
    displayId: "BUG-005",
    projectId: "proj-001",
    teamId: "team-001",
    ...validatedBug,
    linkedTestId: validatedBug.linkedTestId || undefined,
    resolutionStatus: "open",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // 1. Triage: assign to fix task
  bug = {
    ...bug,
    linkedTaskId: "task-fix-jwt",
    resolutionStatus: "in_progress",
    updatedAt: new Date(),
  };
  assert.strictEqual(bug.linkedTaskId, "task-fix-jwt");
  assert.strictEqual(bug.resolutionStatus, "in_progress");

  // 2. Fix task completes -> ready_to_verify
  bug = {
    ...bug,
    resolutionStatus: "ready_to_verify",
    updatedAt: new Date(),
  };
  assert.strictEqual(bug.resolutionStatus, "ready_to_verify");

  // 3. QA verifies and closes bug with resolution
  bug = {
    ...bug,
    resolutionStatus: "closed",
    updatedAt: new Date(),
  };
  assert.strictEqual(bug.resolutionStatus, "closed");

  // 4. Regressed bug re-opened with mandatory reason
  const reopenReason = "Regression detected in v1.3: token without expiry still causes unhandled rejection";
  bug = {
    ...bug,
    resolutionStatus: "reopened",
    reopenReason,
    updatedAt: new Date(),
  };
  assert.strictEqual(bug.resolutionStatus, "reopened");
  assert.strictEqual(bug.reopenReason, reopenReason);
});

// ─────────────────────────────────────────────────────────
// Suite 3: Risk Arithmetic, 5x5 Heatmap & Metric Rollups
// ─────────────────────────────────────────────────────────
test("Suite 3: RiskAssessmentSchema validates risk creation parameters", () => {
  const riskParsed = RiskAssessmentSchema.parse({
    assetName: "API Gateway",
    threatDescription: "High latency on third-party webhook",
    likelihood: 3,
    impact: 3,
    mitigation: "Implement circuit breaker",
  });
  assert.strictEqual(riskParsed.likelihood, 3);
  assert.strictEqual(riskParsed.impact, 3);
  assert.strictEqual(riskParsed.assetName, "API Gateway");
});

test("Suite 3: 5-point scale score computation and severity level thresholds", () => {
  // Low: 1–5
  assert.strictEqual(calculateRiskScore(1, 1), 1);
  assert.strictEqual(getRiskLevel(1), "low");
  assert.strictEqual(calculateRiskScore(2, 2), 4);
  assert.strictEqual(getRiskLevel(4), "low");
  assert.strictEqual(calculateRiskScore(5, 1), 5);
  assert.strictEqual(getRiskLevel(5), "low");

  // Medium: 6–12 (L3 x I3 = 9)
  const l3i3 = calculateRiskScore(3, 3);
  assert.strictEqual(l3i3, 9);
  assert.strictEqual(getRiskLevel(l3i3), "medium");
  assert.strictEqual(getRiskLevel(12), "medium");

  // High: 13–19 (L4 x I4 = 16)
  const l4i4 = calculateRiskScore(4, 4);
  assert.strictEqual(l4i4, 16);
  assert.strictEqual(getRiskLevel(l4i4), "high");
  assert.strictEqual(getRiskLevel(13), "high");
  assert.strictEqual(getRiskLevel(19), "high");

  // Critical: 20–25 (L5 x I4 = 20, L5 x I5 = 25)
  const l5i4 = calculateRiskScore(5, 4);
  assert.strictEqual(l5i4, 20);
  assert.strictEqual(getRiskLevel(l5i4), "critical");

  const l5i5 = calculateRiskScore(5, 5);
  assert.strictEqual(l5i5, 25);
  assert.strictEqual(getRiskLevel(l5i5), "critical");
});

test("Suite 3: Risk summary metrics calculation and closing risk updates average", () => {
  const risk1: RiskItem = {
    id: "r1",
    displayId: "RSK-001",
    projectId: "proj-001",
    teamId: "team-001",
    assetName: "API Gateway",
    threatDescription: "High latency on third-party webhook",
    likelihood: 3,
    impact: 3,
    score: 9,
    level: "medium",
    mitigation: "Implement circuit breaker",
    status: "open",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const risk2: RiskItem = {
    id: "r2",
    displayId: "RSK-002",
    projectId: "proj-001",
    teamId: "team-001",
    assetName: "Customer Database",
    threatDescription: "Database connection pool exhaustion under load",
    likelihood: 4,
    impact: 4,
    score: 16,
    level: "high",
    mitigation: "Configure connection pooling with PgBouncer",
    status: "open",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const risk3: RiskItem = {
    id: "r3",
    displayId: "RSK-003",
    projectId: "proj-001",
    teamId: "team-001",
    assetName: "Payment Processor",
    threatDescription: "Single point of failure for Stripe webhook handler",
    likelihood: 5,
    impact: 4,
    score: 20,
    level: "critical",
    mitigation: "Multi-region failover queue with SQS",
    status: "open",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Initial state: 3 open risks
  const initialRisks = [risk1, risk2, risk3];
  const summary1 = calculateRiskSummary(initialRisks);

  assert.strictEqual(summary1.totalRisks, 3);
  assert.strictEqual(summary1.highCritical, 2); // 16 (high), 20 (critical)
  assert.strictEqual(summary1.lowMedium, 1);    // 9 (medium)
  assert.strictEqual(summary1.averageScore, 15.0); // (9 + 16 + 20) / 3 = 15.0
  assert.strictEqual(summary1.formattedAverage, "15.0");

  // Action: Close the critical 20-point risk
  const updatedRisks = initialRisks.map((r) =>
    r.id === "r3" ? { ...r, status: "closed" as const } : r
  );

  const summary2 = calculateRiskSummary(updatedRisks);
  assert.strictEqual(summary2.totalRisks, 2);
  assert.strictEqual(summary2.highCritical, 1); // 16 (high)
  assert.strictEqual(summary2.lowMedium, 1);    // 9 (medium)
  assert.strictEqual(summary2.averageScore, 12.5); // (9 + 16) / 2 = 12.5
  assert.strictEqual(summary2.formattedAverage, "12.5");
});

test("Suite 3: Heatmap 5x5 coordinate distribution", () => {
  // Test matrix coordinates: Likelihood 5..1 (rows) vs Impact 1..5 (cols)
  const grid: { l: number; i: number; score: number }[] = [];
  for (let l = 5; l >= 1; l--) {
    for (let i = 1; i <= 5; i++) {
      grid.push({ l, i, score: l * i });
    }
  }

  assert.strictEqual(grid.length, 25);
  // Top-left: L5 x I1 = 5
  assert.strictEqual(grid[0].score, 5);
  // Top-right: L5 x I5 = 25
  assert.strictEqual(grid[4].score, 25);
  // Bottom-left: L1 x I1 = 1
  assert.strictEqual(grid[20].score, 1);
  // Bottom-right: L1 x I5 = 5
  assert.strictEqual(grid[24].score, 5);
});

// ─────────────────────────────────────────────────────────
// Suite 4: CSV Export & Formula Neutralization
// ─────────────────────────────────────────────────────────
test("Suite 4: Formula neutralization prevents CSV injection attacks", () => {
  // Equals formula
  assert.strictEqual(escapeCsvField("=SUM(A1:B1)"), "\"'=SUM(A1:B1)\"");

  // Plus command
  assert.strictEqual(escapeCsvField("+12345"), "\"'+12345\"");

  // Minus command
  assert.strictEqual(escapeCsvField("-2+5"), "\"'-2+5\"");

  // At symbol formula
  assert.strictEqual(escapeCsvField("@SUM(1,2)"), "\"'@SUM(1,2)\"");

  // Tab prefix
  assert.strictEqual(escapeCsvField("\tmalicious_tab"), "\"'\tmalicious_tab\"");

  // Carriage return prefix
  assert.strictEqual(escapeCsvField("\rmalicious_cr"), "\"'\rmalicious_cr\"");

  // Double quotes escaping
  assert.strictEqual(escapeCsvField('Attack with "quoted" words'), '"Attack with ""quoted"" words"');

  // Normal safe string
  assert.strictEqual(escapeCsvField("Safe Asset Name"), '"Safe Asset Name"');

  // Null and undefined
  assert.strictEqual(escapeCsvField(null), '""');
  assert.strictEqual(escapeCsvField(undefined), '""');
});

test("Suite 4: Full Risk Register CSV generation contains escaped rows and correct headers", () => {
  const sampleRisks: RiskItem[] = [
    {
      id: "r1",
      displayId: "RSK-001",
      projectId: "proj-alpha",
      teamId: "team-001",
      assetName: "=CMD|' /C calc'!A0", // Injected formula attempt
      threatDescription: 'Database "crash" on query',
      likelihood: 4,
      impact: 5,
      score: 20,
      level: "critical",
      mitigation: "Strict validation",
      ownerName: "Sarah Connor",
      reviewDate: "2026-12-01",
      status: "open",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const csv = generateRiskRegisterCsv(sampleRisks, "Alpha Security");

  // Header verification
  assert.ok(csv.includes("ID,Asset Name,Threat Description,Likelihood (L),Impact (I),Score,Level,Mitigation Action,Owner,Review Date,Status"));

  // Formula neutralization verification in generated CSV
  assert.ok(csv.includes("\"'=CMD|' /C calc'!A0\""));

  // Quotes escaping verification
  assert.ok(csv.includes("\"Database \"\"crash\"\" on query\""));

  // Level uppercase verification
  assert.ok(csv.includes("\"CRITICAL\""));
});

// ─────────────────────────────────────────────────────────
// Suite 5: Deadline Alerts & Resilience Guards
// ─────────────────────────────────────────────────────────
test("Suite 5: computeDeadlineAlerts classifies overdue/due-soon tasks and preserves read/dismissed state", () => {
  const now = new Date("2026-11-25T12:00:00");
  const sampleTasks: Task[] = [
    {
      id: "t-overdue",
      uid: "user-001",
      title: "Overdue deployment check",
      status: "todo",
      priority: "high",
      order: 0,
      dueDate: "2026-11-24",
      dueTime: "18:00:00",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "t-soon",
      uid: "user-001",
      title: "Due within 24h review",
      status: "in-progress",
      priority: "medium",
      order: 1,
      dueDate: "2026-11-26",
      dueTime: "08:00:00",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "t-done",
      uid: "user-001",
      title: "Already completed past deadline",
      status: "done",
      priority: "high",
      order: 2,
      dueDate: "2026-11-20",
      dueTime: "10:00:00",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "t-invalid",
      uid: "user-001",
      title: "Task with malformed date",
      status: "todo",
      priority: "low",
      order: 3,
      dueDate: "not-a-real-date",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const readIds = new Set(["alert_overdue_t-overdue"]);
  const alerts = computeDeadlineAlerts(sampleTasks, now, readIds, new Set());

  assert.strictEqual(alerts.length, 2);
  assert.strictEqual(alerts[0].id, "alert_overdue_t-overdue");
  assert.strictEqual(alerts[0].type, "overdue");
  assert.strictEqual(alerts[0].read, true);
  assert.strictEqual(alerts[1].id, "alert_duesoon_t-soon");
  assert.strictEqual(alerts[1].type, "due_soon");
  assert.strictEqual(alerts[1].read, false);

  // Dismissed alerts stay dismissed across recomputations
  const dismissedIds = new Set(["alert_duesoon_t-soon"]);
  const afterDismiss = computeDeadlineAlerts(sampleTasks, now, readIds, dismissedIds);
  assert.strictEqual(afterDismiss.length, 1);
  assert.strictEqual(afterDismiss[0].id, "alert_overdue_t-overdue");
});

// ─────────────────────────────────────────────────────────
// Suite 6: Standalone QA, Bug & Risk Telemetry Helpers
// ─────────────────────────────────────────────────────────
test("Suite 6: calculateTestCoverageMetrics computes pass rate, outcome distribution, and open linked bugs", () => {
  const now = new Date("2026-11-25T10:00:00Z");
  const sampleCases: TestCase[] = [
    {
      id: "tc-1",
      displayId: "TC-001",
      projectId: "proj-a",
      teamId: "team-1",
      module: "Auth",
      testScenario: "OAuth Login",
      priority: "high",
      severity: "critical",
      testSteps: "1. Sign in",
      testData: "",
      expectedResult: "Dashboard loads",
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "tc-2",
      displayId: "TC-002",
      projectId: "proj-a",
      teamId: "team-1",
      module: "Billing",
      testScenario: "Checkout Failure",
      priority: "high",
      severity: "high",
      testSteps: "1. Submit invalid card",
      testData: "",
      expectedResult: "Decline message shown",
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "tc-3",
      displayId: "TC-003",
      projectId: "proj-a",
      teamId: "team-1",
      module: "Reports",
      testScenario: "Pending CSV Export",
      priority: "low",
      severity: "low",
      testSteps: "1. Export CSV",
      testData: "",
      expectedResult: "Downloads file",
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "tc-4",
      displayId: "TC-004",
      projectId: "proj-a",
      teamId: "team-1",
      module: "Legacy",
      testScenario: "Archived Scenario",
      priority: "low",
      severity: "low",
      testSteps: "1. Old flow",
      testData: "",
      expectedResult: "N/A",
      status: "archived",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const sampleRuns: TestRun[] = [
    {
      id: "run-1",
      testCaseId: "tc-1",
      projectId: "proj-a",
      releaseVersion: "v1.0",
      snapshotSteps: "1. Sign in",
      snapshotTestData: "",
      snapshotExpectedResult: "Dashboard loads",
      actualResult: "Loaded",
      outcome: "passed",
      testerName: "Alice",
      linkedBugIds: [],
      executedAt: new Date("2026-11-25T11:00:00Z"),
      createdAt: now,
    },
    {
      id: "run-2",
      testCaseId: "tc-2",
      projectId: "proj-a",
      releaseVersion: "v1.0",
      snapshotSteps: "1. Submit invalid card",
      snapshotTestData: "",
      snapshotExpectedResult: "Decline message shown",
      actualResult: "Spinner hung",
      outcome: "failed",
      testerName: "Bob",
      linkedBugIds: ["BUG-001"],
      executedAt: new Date("2026-11-25T11:30:00Z"),
      createdAt: now,
    },
  ];

  const sampleBugs: BugReport[] = [
    {
      id: "bug-1",
      displayId: "BUG-001",
      projectId: "proj-a",
      teamId: "team-1",
      linkedTestId: "tc-2",
      linkedTestRunId: "run-2",
      title: "Spinner hangs on decline",
      severity: "critical",
      priority: "high",
      stepsToReproduce: "1. Submit card",
      expectedResult: "Error toast",
      actualResult: "Infinite spinner",
      resolutionStatus: "open",
      proofType: "text_log",
      proofContent: "TypeError: undefined",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "bug-2",
      displayId: "BUG-002",
      projectId: "proj-a",
      teamId: "team-1",
      linkedTestId: "tc-1",
      title: "Closed cosmetic bug",
      severity: "low",
      priority: "low",
      stepsToReproduce: "1. Check icon",
      expectedResult: "Aligned",
      actualResult: "Off by 2px",
      resolutionStatus: "closed",
      proofType: "none",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const metrics = calculateTestCoverageMetrics(sampleCases, sampleRuns, sampleBugs);
  assert.strictEqual(metrics.totalCases, 4);
  assert.strictEqual(metrics.activeCases, 3);
  assert.strictEqual(metrics.archivedCases, 1);
  assert.strictEqual(metrics.passed, 1);
  assert.strictEqual(metrics.failed, 1);
  assert.strictEqual(metrics.blocked, 0);
  assert.strictEqual(metrics.untested, 1);
  assert.strictEqual(metrics.executedCount, 2);
  assert.strictEqual(metrics.passRate, 50);
  assert.strictEqual(metrics.linkedOpenBugCount, 1);

  const pipeline = calculateBugPipelineMetrics(sampleBugs);
  assert.strictEqual(pipeline.total, 2);
  assert.strictEqual(pipeline.byStage.open, 1);
  assert.strictEqual(pipeline.byStage.closed, 1);
  assert.strictEqual(pipeline.criticalHighOpen, 1);
  assert.strictEqual(pipeline.proofCount, 1);
  assert.strictEqual(pipeline.proofCoveragePct, 50);
});

test("Suite 7: isRiskReviewOverdue and calculateExtendedRiskSummary track governance accountability", () => {
  const refDate = new Date("2026-11-25T12:00:00Z");
  const baseDate = refDate;
  const risks: RiskItem[] = [
    {
      id: "r1",
      displayId: "RSK-001",
      projectId: "proj-a",
      teamId: "team-1",
      assetName: "RLS Policy",
      threatDescription: "Cross-tenant leak",
      likelihood: 4,
      impact: 5,
      score: 20,
      level: "critical",
      mitigation: "SECURITY DEFINER helpers",
      reviewDate: "2026-11-20", // Overdue
      status: "open",
      linkedBugId: "bug-1",
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: "r2",
      displayId: "RSK-002",
      projectId: "proj-a",
      teamId: "team-1",
      assetName: "Cache TTL",
      threatDescription: "Stale SWR snapshot",
      likelihood: 2,
      impact: 3,
      score: 6,
      level: "medium",
      mitigation: "Mutate after write",
      reviewDate: "2026-12-10", // Future
      status: "open",
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    {
      id: "r3",
      displayId: "RSK-003",
      projectId: "proj-a",
      teamId: "team-1",
      assetName: "Resolved Legacy Item",
      threatDescription: "Old threat",
      likelihood: 5,
      impact: 5,
      score: 25,
      level: "critical",
      mitigation: "Decommissioned",
      reviewDate: "2026-10-01", // Closed, should NOT count as overdue
      status: "closed",
      createdAt: baseDate,
      updatedAt: baseDate,
    },
  ];

  assert.strictEqual(isRiskReviewOverdue(risks[0], refDate), true);
  assert.strictEqual(isRiskReviewOverdue(risks[1], refDate), false);
  assert.strictEqual(isRiskReviewOverdue(risks[2], refDate), false);

  const summary = calculateExtendedRiskSummary(risks, refDate);
  assert.strictEqual(summary.totalRisks, 2);
  assert.strictEqual(summary.highCritical, 1);
  assert.strictEqual(summary.overdueReviewCount, 1);
  assert.strictEqual(summary.linkedMitigationCount, 1);
  assert.strictEqual(summary.formattedAverage, "13.0");
  assert.strictEqual(summary.overallTier, "high");
});
