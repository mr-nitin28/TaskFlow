"use client";

import React, { useMemo, useState } from "react";
import { FolderKanban, Layers, Plus } from "lucide-react";
import { Project } from "@/types";
import { useData } from "@/context/DataContext";
import { useToast } from "@/components/ui/Toast";
import ProjectModal from "@/components/projects/ProjectModal";
import CustomSelect, { CustomSelectOption } from "@/components/ui/CustomSelect";

interface WorkspaceScopeBarProps {
  selectedProjectId: string;
  onSelectProject: (projectId: string) => void;
  itemLabel: string;
  scopedCount: number;
  totalCount: number;
}

/**
 * Shared Portfolio vs Single-Project context selector for standalone QA, Bug, and Risk pages.
 */
export default function WorkspaceScopeBar({
  selectedProjectId,
  onSelectProject,
  itemLabel,
  scopedCount,
  totalCount,
}: WorkspaceScopeBarProps) {
  const { projects, teams, createTeam, createProject } = useData();
  const { toast } = useToast();
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [ensuredTeamId, setEnsuredTeamId] = useState<string>("");

  const activeProject =
    selectedProjectId !== "all"
      ? projects.find((p) => p.id === selectedProjectId) || null
      : null;

  const scopeOptions: CustomSelectOption[] = useMemo(
    () => [
      {
        value: "all",
        label: `All Projects (${projects.length} ${projects.length === 1 ? "project" : "projects"})`,
        icon: <Layers size={13} className="text-[#CA5995]" />,
      },
      ...projects.map((p) => ({
        value: p.id,
        label: p.name,
        icon: (
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: p.color || "#5D1C6A" }}
          />
        ),
      })),
    ],
    [projects]
  );

  const handleOpenNewProject = async () => {
    let tid = activeProject?.teamId || teams[0]?.id || "";
    if (!tid) {
      const createdTeam = await createTeam("My Workspace");
      if (createdTeam) {
        tid = createdTeam.id;
      }
    }
    setEnsuredTeamId(tid);
    setIsProjectModalOpen(true);
  };

  const handleSaveProject = async (projectData: Partial<Project>) => {
    const created = await createProject({
      ...projectData,
      teamId: projectData.teamId || ensuredTeamId || teams[0]?.id,
    });
    if (created) {
      toast(`Project "${created.name}" created`, "success");
      onSelectProject(created.id);
    }
  };

  return (
    <>
      <div className="bg-white border border-border-default rounded-2xl px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#5D1C6A]">
            <Layers size={14} className="text-[#CA5995]" />
            <span>Workspace Scope</span>
          </div>

          <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-52">
            <CustomSelect
              ariaLabel="Filter by project scope"
              options={scopeOptions}
              value={activeProject ? activeProject.id : "all"}
              onChange={onSelectProject}
              variant="cream"
              fullWidth
              className="sm:w-64"
            />
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <div className="text-[11px] font-semibold text-text-muted tabular-nums">
            Showing <strong className="text-[#2D0A35] font-extrabold">{scopedCount}</strong>
            {selectedProjectId !== "all" && totalCount !== scopedCount
              ? ` of ${totalCount}`
              : ""}{" "}
            {itemLabel}
          </div>

          <button
            type="button"
            onClick={handleOpenNewProject}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-purple-200 bg-purple-50 text-[#5D1C6A] hover:bg-purple-100 text-xs font-bold transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D1C6A]"
          >
            <Plus size={13} />
            <FolderKanban size={13} />
            <span>New Project</span>
          </button>
        </div>
      </div>

      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleSaveProject}
        initialData={null}
        teamId={ensuredTeamId || teams[0]?.id || ""}
      />
    </>
  );
}
