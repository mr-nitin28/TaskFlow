"use client";

import React, { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { Project, Task, ProjectStatus } from "@/types";
import { FolderKanban, Plus, Filter, Calendar, Layers, Search, LayoutGrid, GanttChartSquare, ChevronDown } from "lucide-react";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

import CustomSelect from "@/components/ui/CustomSelect";
import ProjectCard from "@/components/projects/ProjectCard";
import ProjectModal from "@/components/projects/ProjectModal";
import ProjectTimelineView from "@/components/projects/ProjectTimelineView";

export default function ProjectsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { teams, projects, tasks, fetchTeamMembers, createProject, updateProject, deleteProject } = useData();

  const [selectedTeamId, setSelectedTeamId] = useState<string>(teams[0]?.id || "");
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "timeline">("grid");

  // Options for CustomSelects
  const teamOptions = useMemo(() => {
    if (teams.length === 0) return [{ value: "", label: "No teams available" }];
    return teams.map((t) => ({ value: t.id, label: `👥 ${t.name}` }));
  }, [teams]);

  const statusOptions = [
    { value: "all", label: "All Statuses" },
    { value: "active", label: "Active" },
    { value: "planning", label: "Planning" },
    { value: "completed", label: "Completed" },
    { value: "on_hold", label: "On Hold" },
  ];

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  // Set default team if not set
  React.useEffect(() => {
    if (teams.length > 0 && !selectedTeamId) {
      setSelectedTeamId(teams[0].id);
    }
  }, [teams, selectedTeamId]);

  // Load team members for timeline view
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  React.useEffect(() => {
    if (!selectedTeamId) return;
    fetchTeamMembers(selectedTeamId).then(setTeamMembers).catch(console.error);
  }, [selectedTeamId]);

  // Filter projects by team, status, search
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const matchTeam = selectedTeamId ? p.teamId === selectedTeamId : true;
      const matchStatus = statusFilter !== "all" ? p.status === statusFilter : true;
      const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchTeam && matchStatus && matchSearch;
    });
  }, [projects, selectedTeamId, statusFilter, searchQuery]);

  // Set first project as selected by default if available
  React.useEffect(() => {
    if (filteredProjects.length > 0 && !selectedProject) {
      setSelectedProject(filteredProjects[0]);
    }
  }, [filteredProjects, selectedProject]);

  const handleCreateProject = () => {
    if (!selectedTeamId) {
      toast("Please create or select a team first", "error");
      return;
    }
    setEditingProject(null);
    setIsModalOpen(true);
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setIsModalOpen(true);
  };

  const handleSaveProject = async (projectData: Partial<Project>) => {
    try {
      if (editingProject) {
        await updateProject(editingProject.id, projectData);
        toast("Project updated successfully!", "success");
      } else {
        const created = await createProject(projectData);
        if (created) {
          toast(`Project "${created.name}" created!`, "success");
          setSelectedProject(created);
        }
      }
    } catch (err: any) {
      toast(err.message || "Failed to save project", "error");
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      await deleteProject(projectId);
      toast("Project deleted", "success");
      if (selectedProject?.id === projectId) {
        setSelectedProject(null);
      }
    } catch (err: any) {
      toast(err.message || "Failed to delete project", "error");
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-4 sm:p-8">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-emerald-100 text-emerald-700">
              <FolderKanban size={24} />
            </div>
            Projects & Timeline Hub
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Organize team tasks into milestone projects, monitor deadlines, and view visual timeline roadmaps.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={handleCreateProject} className="shadow-md shadow-emerald-500/20">
            <Plus size={16} /> Create Project
          </Button>
        </div>
      </div>

      {/* Team Selector & Controls Row */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
        {/* Team Selector */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Team Workspace:
          </span>
          <CustomSelect
            options={teamOptions}
            value={selectedTeamId}
            onChange={(val) => {
              setSelectedTeamId(val);
              setSelectedProject(null);
            }}
          />
        </div>

        {/* Filters & View Switches */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[180px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects..."
              className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-500 focus:bg-white font-medium shadow-xs"
            />
          </div>

          {/* Status Filter */}
          <CustomSelect
            options={statusOptions}
            value={statusFilter}
            onChange={setStatusFilter}
          />

          {/* View Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
            <button
              onClick={() => setViewMode("grid")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === "grid" ? "bg-white text-emerald-700 shadow-xs" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <LayoutGrid size={13} /> Grid
            </button>
            <button
              onClick={() => setViewMode("timeline")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === "timeline" ? "bg-white text-emerald-700 shadow-xs" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <GanttChartSquare size={13} /> Timeline
            </button>
          </div>
        </div>
      </div>

      {/* Projects Grid or Timeline Content */}
      {filteredProjects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <FolderKanban size={32} />
          </div>
          <h3 className="text-base font-extrabold text-slate-900">No Projects Found</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto font-medium leading-relaxed">
            {teams.length === 0
              ? "You haven't created a Team workspace yet. Navigate to Teams to setup your team first."
              : "No projects match your filter. Create a new project to start scheduling team milestones."}
          </p>
          {teams.length > 0 && (
            <Button onClick={handleCreateProject} className="mx-auto">
              <Plus size={16} /> Create First Project
            </Button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              tasks={tasks}
              onEdit={handleEditProject}
              onDelete={handleDeleteProject}
              onSelect={setSelectedProject}
              isSelected={selectedProject?.id === project.id}
            />
          ))}
        </div>
      ) : (
        selectedProject && (
          <ProjectTimelineView
            project={selectedProject}
            tasks={tasks}
            members={teamMembers}
          />
        )
      )}

      {/* Project Modal */}
      {selectedTeamId && (
        <ProjectModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveProject}
          initialData={editingProject}
          teamId={selectedTeamId}
        />
      )}
    </div>
  );
}
