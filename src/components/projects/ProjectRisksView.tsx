"use client";

import React, { Suspense } from "react";
import { Project } from "@/types";
import RisksWorkspace from "@/components/risks/RisksWorkspace";

interface ProjectRisksViewProps {
  project: Project;
  onNavigateToBug?: (bugId: string) => void;
  onNavigateToTask?: (taskId: string) => void;
}

export default function ProjectRisksView({
  project,
  onNavigateToBug,
  onNavigateToTask,
}: ProjectRisksViewProps) {
  return (
    <Suspense fallback={null}>
      <RisksWorkspace
        lockedProject={project}
        onNavigateToBug={onNavigateToBug}
        onNavigateToTask={onNavigateToTask}
      />
    </Suspense>
  );
}
