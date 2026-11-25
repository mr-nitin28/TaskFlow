"use client";

import { LayoutGrid, List, Search } from "lucide-react";
import type { NoteStatus } from "@/types";
import CustomSelect from "@/components/ui/CustomSelect";

export type NoteViewMode = "grid" | "list";
export type NoteSortOption = "newest" | "oldest" | "title" | "recently-updated";
export type NoteFilterStatus = NoteStatus | "all" | "pinned" | "favorites";

const SORTS = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "recently-updated", label: "Recently Updated" },
  { value: "title", label: "Name (A-Z)" },
];

const FILTERS: { value: NoteFilterStatus; label: string }[] = [
  { value: "all", label: "All Notes" },
  { value: "active", label: "Active" },
  { value: "draft", label: "Drafts" },
  { value: "pinned", label: "Pinned" },
  { value: "favorites", label: "Favorites" },
  { value: "archived", label: "Archived" },
];

interface NoteToolbarProps {
  search: string;
  onSearchChange: (v: string) => void;
  viewMode: NoteViewMode;
  onViewModeChange: (v: NoteViewMode) => void;
  sort: NoteSortOption;
  onSortChange: (v: NoteSortOption) => void;
  filter: NoteFilterStatus;
  onFilterChange: (v: NoteFilterStatus) => void;
}

export default function NoteToolbar({
  search,
  onSearchChange,
  viewMode,
  onViewModeChange,
  sort,
  onSortChange,
  filter,
  onFilterChange,
}: NoteToolbarProps) {
  return (
    <div className="flex flex-col gap-3 mb-6 md:flex-row md:items-center md:justify-between md:gap-4">
      {/* Left: Search Input */}
      <div className="relative flex-1 max-w-md">
        <Search
          size={15}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search notes..."
          className="w-full rounded-2xl border border-border-default bg-white py-2.5 pl-10 pr-3.5 text-xs font-bold text-[#2D0A35] placeholder:text-text-muted shadow-xs outline-none transition-all focus:border-[#5D1C6A] focus:ring-2 focus:ring-[#5D1C6A]/10"
        />
      </div>

      {/* Right: Custom Select Controls & View Mode Toggle */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Filter Dropdown */}
        <CustomSelect
          options={FILTERS}
          value={filter}
          onChange={(val) => onFilterChange(val as NoteFilterStatus)}
        />

        {/* Sort Dropdown */}
        <CustomSelect
          options={SORTS}
          value={sort}
          onChange={(val) => onSortChange(val as NoteSortOption)}
        />

        {/* View mode toggle */}
        <div className="flex items-center bg-surface-sunken border border-border-default rounded-2xl p-1 shadow-2xs">
          <button
            onClick={() => onViewModeChange("grid")}
            className={`flex items-center justify-center size-8 rounded-xl transition-all duration-200 cursor-pointer ${
              viewMode === "grid"
                ? "bg-[#5D1C6A] text-white shadow-xs"
                : "bg-transparent text-text-secondary hover:text-[#2D0A35]"
            }`}
            title="Grid view"
          >
            <LayoutGrid size={15} />
          </button>
          <button
            onClick={() => onViewModeChange("list")}
            className={`flex items-center justify-center size-8 rounded-xl transition-all duration-200 cursor-pointer ${
              viewMode === "list"
                ? "bg-[#5D1C6A] text-white shadow-xs"
                : "bg-transparent text-text-secondary hover:text-[#2D0A35]"
            }`}
            title="List view"
          >
            <List size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
