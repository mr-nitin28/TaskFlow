export interface Task {
    id: string;
    uid: string;
    title: string;
    description?: string;
    status: "todo" | "in-progress" | "done";
    priority: "low" | "medium" | "high";
    dueDate?: string;
    dueTime?: string;
    recurrence?: "none" | "daily" | "weekly" | "weekdays";
    order: number;
    teamId?: string;
    projectId?: string;
    assignedTo?: string;
    linkedBugId?: string;
    estimatedHours?: number;
    actualHours?: number;
    createdAt: Date;
    updatedAt: Date;
}

export type ProjectStatus = "active" | "planning" | "completed" | "on_hold";
export type InviteStatus = "pending" | "accepted" | "expired" | "cancelled";

export interface Project {
    id: string;
    teamId: string;
    name: string;
    description?: string;
    color: string;
    status: ProjectStatus;
    startDate: string;
    endDate?: string;
    createdBy?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface TeamInvitation {
    id: string;
    teamId: string;
    email: string;
    role: "leader" | "manager" | "member";
    token: string;
    status: InviteStatus;
    invitedBy: string;
    createdAt: Date;
    expiresAt: Date;
}

export interface WorkloadMetrics {
    userId: string;
    displayName: string;
    email: string;
    activeTaskCount: number;
    workloadIndex: number;
    saturationState: "underloaded" | "optimal" | "overloaded";
    onTimeCompletionRate: number;
}

export type NoteStatus = "active" | "archived" | "draft";

export interface Note {
    id: string;
    uid: string;
    title: string;
    content: string; // JSON stringified: { text: string, images: string[], links: {title, url}[], order: number }
    taskId?: string;
    color: string;
    status: NoteStatus;
    isPinned: boolean;
    isFavorite: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface RichNoteContent {
    text: string;
    images?: string[];
    links?: { title: string; url: string }[];
    order?: number;
}

export interface Credential {
    id: string;
    uid: string;
    platform: string;
    username: string;
    encryptedPassword?: string;
    rawPassword?: string; 
    url?: string;
    color?: string;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface Profile {
    id: string;
    displayName: string;
    email: string;
    jobTitle?: string;
    updatedAt: Date;
}

export interface Team {
    id: string;
    name: string;
    createdBy: string;
    createdAt: Date;
}

export interface TeamMember {
    id: string;
    teamId: string;
    userId: string;
    role: "leader" | "manager" | "member";
    joinedAt: Date;
    profile?: Profile;
}

// ── Test Cases & Execution Types ───────────────────────
export type TestPriority = "low" | "medium" | "high";
export type TestSeverity = "low" | "medium" | "high" | "critical";
export type TestRunOutcome = "passed" | "failed" | "blocked";
export type TestCaseStatus = "active" | "archived";

export interface TestCase {
    id: string;
    displayId: string; // e.g. TC-001
    projectId: string;
    teamId: string;
    module: string;
    testScenario: string;
    priority: TestPriority;
    severity: TestSeverity;
    testSteps: string;
    testData: string;
    expectedResult: string;
    status: TestCaseStatus;
    createdBy?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface TestRun {
    id: string;
    testCaseId: string;
    projectId: string;
    releaseVersion: string;
    snapshotSteps: string;
    snapshotTestData: string;
    snapshotExpectedResult: string;
    actualResult: string;
    outcome: TestRunOutcome;
    notes?: string;
    testerId?: string;
    testerName: string;
    linkedBugIds?: string[];
    executedAt: Date;
    createdAt: Date;
}

// ── Bug Reports Types ──────────────────────────────────
export type BugSeverity = "low" | "medium" | "high" | "critical";
export type BugPriority = "low" | "medium" | "high";
export type BugResolutionStatus = "open" | "in_progress" | "ready_to_verify" | "closed" | "reopened";
export type BugProofType = "none" | "text_log" | "image";

export interface BugReport {
    id: string;
    displayId: string; // e.g. BUG-001
    projectId: string;
    teamId: string;
    linkedTestId?: string; // TestCase id
    linkedTestDisplayId?: string; // e.g. TC-001
    linkedTestRunId?: string;
    linkedTaskId?: string; // Task id
    title: string;
    severity: BugSeverity;
    priority: BugPriority;
    stepsToReproduce: string;
    expectedResult: string;
    actualResult: string;
    resolutionStatus: BugResolutionStatus;
    reopenReason?: string;
    proofType: BugProofType;
    proofContent?: string;
    proofContributorName?: string;
    proofUpdatedAt?: Date;
    reportedBy?: string;
    reportedByName?: string;
    createdAt: Date;
    updatedAt: Date;
}

// ── Risk Management Types ──────────────────────────────
export type RiskLikelihood = 1 | 2 | 3 | 4 | 5;
export type RiskImpact = 1 | 2 | 3 | 4 | 5;
export type RiskLevel = "low" | "medium" | "high" | "critical";
export type RiskStatus = "open" | "closed" | "reopened";

export interface RiskItem {
    id: string;
    displayId: string; // e.g. RSK-001
    projectId: string;
    teamId: string;
    assetName: string;
    threatDescription: string;
    likelihood: RiskLikelihood;
    impact: RiskImpact;
    score: number; // likelihood * impact (1-25)
    level: RiskLevel;
    mitigation: string;
    ownerId?: string;
    ownerName?: string;
    reviewDate?: string;
    status: RiskStatus;
    linkedBugId?: string;
    linkedBugDisplayId?: string;
    linkedTestRunId?: string;
    linkedTaskId?: string;
    createdBy?: string;
    createdAt: Date;
    updatedAt: Date;
}



