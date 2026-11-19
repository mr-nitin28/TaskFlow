import * as z from "zod";

export const TaskSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title cannot exceed 100 characters"),
  description: z.string().optional(),
  status: z.enum(["todo", "in-progress", "done"]),
  priority: z.enum(["low", "medium", "high"]),
  dueDate: z.string().optional().nullable(),
  dueTime: z.string().optional().nullable(),
  recurrence: z.enum(["none", "daily", "weekly", "weekdays"]).optional().nullable(),
  order: z.number().int().optional(),
  teamId: z.string().optional().nullable(),
  projectId: z.string().optional().nullable(),
  assignedTo: z.string().optional().nullable(),
});

export type TaskFormValues = z.infer<typeof TaskSchema>;

export const TestCaseSchema = z.object({
  module: z.string().min(1, "Module name is required").max(60),
  testScenario: z.string().min(1, "Test scenario is required").max(200),
  priority: z.enum(["low", "medium", "high"]),
  severity: z.enum(["low", "medium", "high", "critical"]),
  testSteps: z.string().min(1, "Test steps are required"),
  testData: z.string().optional().default(""),
  expectedResult: z.string().min(1, "Expected result is required"),
});

export type TestCaseFormValues = z.infer<typeof TestCaseSchema>;

export const TestRunSchema = z.object({
  releaseVersion: z.string().min(1, "Release version is required").max(50),
  outcome: z.enum(["passed", "failed", "blocked"]),
  actualResult: z.string().min(1, "Actual result is required"),
  notes: z.string().optional().default(""),
  testerName: z.string().min(1, "Tester name is required"),
});

export type TestRunFormValues = z.infer<typeof TestRunSchema>;

export const BugReportSchema = z.object({
  title: z.string().min(1, "Bug summary is required").max(150),
  severity: z.enum(["low", "medium", "high", "critical"]),
  priority: z.enum(["low", "medium", "high"]),
  stepsToReproduce: z.string().min(1, "Steps to reproduce are required"),
  expectedResult: z.string().min(1, "Expected result is required"),
  actualResult: z.string().min(1, "Actual result is required"),
  linkedTestId: z.string().optional().nullable(),
  proofType: z.enum(["none", "text_log", "image"]).default("none"),
  proofContent: z.string().optional().default(""),
  proofContributorName: z.string().optional().default(""),
});

export type BugReportFormValues = z.infer<typeof BugReportSchema>;

export const RiskAssessmentSchema = z.object({
  assetName: z.string().min(1, "Asset name is required").max(100),
  threatDescription: z.string().min(1, "Threat description is required").max(300),
  likelihood: z.number().int().min(1).max(5),
  impact: z.number().int().min(1).max(5),
  mitigation: z.string().min(1, "Mitigation action is required"),
  ownerId: z.string().optional().nullable(),
  reviewDate: z.string().optional().nullable(),
  linkedBugId: z.string().optional().nullable(),
  linkedTaskId: z.string().optional().nullable(),
});

export type RiskAssessmentFormValues = z.infer<typeof RiskAssessmentSchema>;

export const NoteSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title cannot exceed 100 characters"),
  content: z.string().optional(),
  color: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, "Invalid color format").default("#ffffff"),
});

export type NoteFormValues = z.infer<typeof NoteSchema>;

