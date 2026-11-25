"use client";

import React, { Suspense } from "react";
import { Project } from "@/types";
import TestCasesWorkspace, {
  type ReportBugFromTestPrefill,
} from "@/components/test-cases/TestCasesWorkspace";

interface ProjectTestCasesViewProps {
  project: Project;
  onNavigateToBug?: (bugId: string) => void;
  onRequestReportBug?: (prefill: ReportBugFromTestPrefill) => void;
}

export default function ProjectTestCasesView({
  project,
  onNavigateToBug,
  onRequestReportBug,
}: ProjectTestCasesViewProps) {
  return (
    <Suspense fallback={null}>
      <TestCasesWorkspace
        lockedProject={project}
        onNavigateToBug={onNavigateToBug}
        onRequestReportBug={onRequestReportBug}
      />
    </Suspense>
  );
}
