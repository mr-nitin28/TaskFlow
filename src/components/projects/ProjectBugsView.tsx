"use client";

import React, { Suspense } from "react";
import { Project } from "@/types";
import BugsWorkspace, {
  type InitialBugPrefill,
} from "@/components/bugs/BugsWorkspace";

export type { InitialBugPrefill };

interface ProjectBugsViewProps {
  project: Project;
  initialNewBugData?: InitialBugPrefill | null;
  onClearInitialNewBug?: () => void;
  onNavigateToTask?: (taskId: string) => void;
  onNavigateToTestCase?: (tcId: string) => void;
}

export default function ProjectBugsView({
  project,
  initialNewBugData,
  onClearInitialNewBug,
  onNavigateToTask,
  onNavigateToTestCase,
}: ProjectBugsViewProps) {
  return (
    <Suspense fallback={null}>
      <BugsWorkspace
        lockedProject={project}
        initialNewBugData={initialNewBugData}
        onClearInitialNewBug={onClearInitialNewBug}
        onNavigateToTask={onNavigateToTask}
        onNavigateToTestCase={onNavigateToTestCase}
      />
    </Suspense>
  );
}
