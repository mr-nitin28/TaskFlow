"use client";

import { LayoutGrid, List, ArrowUpDown, Search, Filter } from "lucide-react";
import type { NoteStatus } from "@/types";

export type SheetViewMode = "grid" | "list";
export type SheetSortOption = "newest" | "oldest" | "title" | "recently-updated";
export type SheetFilterStatus = NoteStatus | "all" | "pinned" | "favorites";

const SORTS = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "recently-updated", label: "Recently Updated" },
  { value: "title", label: "Title (A-Z)" },
] as const;

const FILTERS: { value: SheetFilterStatus; label: string }[] = [
  { value: "all", label: "All Sheets" },
  { value: "active", label: "Active" },
  { value: "draft", label: "Drafts" },
  { value: "pinned", label: "Pinned" },
  { value: "favorites", label: "Favorites" },
  { value: "archived", label: "Archived" },
];

interface SheetToolbarProps {
  search: string;
  onSearchChange: (v: string) => void;
  viewMode: SheetViewMode;
  onViewModeChange: (v: SheetViewMode) => void;
  sort: SheetSortOption;
  onSortChange: (v: SheetSortOption) => void;
  filter: SheetFilterStatus;
  onFilterChange: (v: SheetFilterStatus) => void;
}

export default function SheetToolbar({
  search,
  onSearchChange,
  viewMode,
  onViewModeChange,
  sort,
  onSortChange,
  filter,
  onFilterChange,
}: SheetToolbarProps) {
  return (
    <div className="flex flex-col gap-3 mb-6 md:flex-row md:items-center md:justify-between md:gap-4">
      {/* Left: Search */}
      <div className="relative flex-1 max-w-md">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search sheets..."
          className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-3.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 shadow-sm outline-none transition-colors duration-200 focus:border-secondary-500 focus:ring-2 focus:ring-secondary-500/10"
        />
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2.5 flex-wrap">
        {/* Filter */}
        <div className="relative flex items-center shrink-0">
          <Filter
            size={14}
            className="absolute left-3 text-gray-400 pointer-events-none z-[1]"
          />
          <select
            value={filter}
            onChange={(e) => onFilterChange(e.target.value as SheetFilterStatus)}
            className="w-full md:w-auto md:min-w-[130px] rounded-xl border border-gray-200 bg-white pl-9 pr-8 py-2 text-sm font-medium text-gray-700 outline-none cursor-pointer appearance-none transition-all hover:border-gray-300 focus:border-secondary-500 focus:ring-1 focus:ring-secondary-500 shadow-sm"
          >
            {FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
          <div className="absolute right-3 pointer-events-none text-gray-400">
            <svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </div>

        {/* View toggle */}
        <div className="flex items-center bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
          <button
            onClick={() => onViewModeChange("grid")}
            className={`flex items-center justify-center size-9 transition-all duration-200 cursor-pointer border-none ${
              viewMode === "grid"
                ? "bg-gray-900 text-white"
                : "bg-transparent text-gray-400 hover:text-gray-700 hover:bg-gray-50"
            }`}
            title="Grid view"
            aria-label="Grid view"
          >
            <LayoutGrid size={16} />
          </button>
          <div className="w-px h-5 bg-gray-200" />
          <button
            onClick={() => onViewModeChange("list")}
            className={`flex items-center justify-center size-9 transition-all duration-200 cursor-pointer border-none ${
              viewMode === "list"
                ? "bg-gray-900 text-white"
                : "bg-transparent text-gray-400 hover:text-gray-700 hover:bg-gray-50"
            }`}
            title="List view"
            aria-label="List view"
          >
            <List size={16} />
          </button>
        </div>

        {/* Sort dropdown */}
        <div className="relative flex items-center shrink-0">
          <ArrowUpDown
            size={14}
            className="absolute left-3 text-gray-400 pointer-events-none z-[1]"
          />
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value as SheetSortOption)}
            className="w-full md:w-auto md:min-w-[160px] rounded-xl border border-gray-200 bg-white pl-9 pr-8 py-2 text-sm font-medium text-gray-700 outline-none cursor-pointer appearance-none transition-all hover:border-gray-300 focus:border-secondary-500 focus:ring-1 focus:ring-secondary-500 shadow-sm"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <div className="absolute right-3 pointer-events-none text-gray-400">
            <svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </div>
      </div>
    </div>
  );
}
