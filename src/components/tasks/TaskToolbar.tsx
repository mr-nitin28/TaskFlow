"use client";

import CustomSelect from "@/components/ui/CustomSelect";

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
];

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
                px-4 py-1.5 rounded-full border text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer
                ${isActive
                  ? "bg-[#5D1C6A] border-[#5D1C6A] text-white shadow-xs"
                  : "bg-white border-border-default text-text-secondary hover:text-[#2D0A35] hover:border-[#CA5995]"
                }
              `}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Custom Sort Select */}
      <CustomSelect
        options={SORTS}
        value={sort}
        onChange={(val) => onSortChange(val as SortOption)}
      />
    </div>
  );
}
