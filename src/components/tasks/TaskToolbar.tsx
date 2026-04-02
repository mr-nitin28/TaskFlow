"use client";

import { ArrowUpDown } from "lucide-react";

export type SortOption = "created" | "priority" | "dueDate" | "title";

const FILTERS = [
  { value: "all", label: "All Tasks" },
  { value: "todo", label: "To Do" },
  { value: "in-progress", label: "In Progress" },
  { value: "done", label: "Completed" },
] as const;

const SORTS = [
  { value: "created", label: "Newest First" },
  { value: "priority", label: "Priority" },
  { value: "dueDate", label: "Due Date" },
  { value: "title", label: "Name (A-Z)" },
] as const;

interface TaskToolbarProps {
  filter: string;
  onFilterChange: (v: string) => void;
  sort: SortOption;
  onSortChange: (v: SortOption) => void;
}

export default function TaskToolbar({ filter, onFilterChange, sort, onSortChange }: TaskToolbarProps) {
  return (
    <div className="flex flex-col gap-3 mb-6 md:flex-row md:items-center md:justify-between md:gap-4 md:mb-8">
      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => {
          const isActive = filter === f.value;
          return (
            <button
              key={f.value}
              onClick={() => onFilterChange(f.value)}
              className={`
                px-4 py-1.5 rounded-full border text-sm font-medium whitespace-nowrap transition-all duration-200
                ${isActive
                  ? "bg-gray-900 border-gray-900 text-white shadow-sm"
                  : "bg-white border-gray-200 text-gray-500 hover:text-gray-900 hover:border-gray-300 hover:shadow-sm"
                }
              `}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Sort Dropdown */}
      <div className="relative flex items-center shrink-0">
        <ArrowUpDown size={14} className="absolute left-3 text-gray-400 pointer-events-none z-[1]" />
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          className="w-full md:w-auto md:min-w-[150px] rounded-full border border-gray-200 bg-white pl-9 pr-8 py-1.5 text-sm font-medium text-gray-700 outline-none cursor-pointer appearance-none transition-all hover:border-gray-300 focus:border-gray-900 focus:ring-1 focus:ring-gray-900 shadow-sm"
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        {/* Custom Chevron for select */}
        <div className="absolute right-3 pointer-events-none text-gray-400">
          <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>
    </div>
  );
}
