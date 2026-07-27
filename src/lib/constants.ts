import { Circle, Clock, CheckCircle2 } from "lucide-react";

// ── Task Status Configuration ────────────────────────
export const STATUS_CONFIG = {
  todo: { label: "To Do", color: "#64748B", bg: "bg-primary-100", icon: Circle },
  "in-progress": { label: "In Progress", color: "#F59E0B", bg: "bg-tertiary-50", icon: Clock },
  done: { label: "Done", color: "#10B981", bg: "bg-secondary-50", icon: CheckCircle2 },
} as const;

// ── Task Priority Configuration ──────────────────────
export const PRIORITY_CONFIG = {
  low: { label: "Low", color: "#10B981", bg: "bg-secondary-50", border: "border-secondary-200" },
  medium: { label: "Medium", color: "#F59E0B", bg: "bg-tertiary-50", border: "border-tertiary-200" },
  high: { label: "High", color: "#EF4444", bg: "bg-danger-50", border: "border-danger-200" },
} as const;

// ── Priority sort order ──────────────────────────────
export const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

// ── Note / Sheet Color Palette ───────────────────────
export const NOTE_COLORS = [
  { value: "#ffffff", label: "White", accent: "#CBD5E1" },
  { value: "#fef3c7", label: "Amber", accent: "#F59E0B" },
  { value: "#dbeafe", label: "Sky", accent: "#3B82F6" },
  { value: "#dcfce7", label: "Emerald", accent: "#10B981" },
  { value: "#fce7f3", label: "Rose", accent: "#EC4899" },
  { value: "#ede9fe", label: "Violet", accent: "#8B5CF6" },
  { value: "#ffedd5", label: "Orange", accent: "#F97316" },
] as const;

// ── Note Status Configuration ────────────────────────
export const NOTE_STATUS_CONFIG = {
  active: { label: "Active", color: "#10B981", bg: "rgba(16, 185, 129, 0.10)" },
  draft: { label: "Draft", color: "#F59E0B", bg: "rgba(245, 158, 11, 0.10)" },
  archived: { label: "Archived", color: "#94A3B8", bg: "rgba(148, 163, 184, 0.10)" },
} as const;

// ── Navigation Items ─────────────────────────────────
import { LayoutDashboard, CheckSquare, FileText, Settings, Key, Users, FolderKanban } from "lucide-react";

export const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard", color: "#10B981" },
  { icon: FolderKanban, label: "Projects", href: "/dashboard/projects", color: "#6366F1" },
  { icon: CheckSquare, label: "Tasks", href: "/dashboard/tasks", color: "#10B981" },
  { icon: FileText, label: "Notes", href: "/dashboard/notes", color: "#10B981" },
  { icon: Key, label: "Credentials", href: "/dashboard/credentials", color: "#10B981" },
  { icon: Users, label: "Teams", href: "/dashboard/teams", color: "#10B981" },
  { icon: Settings, label: "Settings", href: "/dashboard/settings", color: "#F59E0B" },
] as const;

// ── Motivational Quotes ──────────────────────────────
export const QUOTES = [
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
  { text: "Small steps every day lead to big results.", author: "Anonymous" },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  { text: "Productivity is never an accident. It is always the result of commitment.", author: "Paul J. Meyer" },
  { text: "Action is the foundational key to all success.", author: "Pablo Picasso" },
] as const;

// ── Helper: get note accent color ────────────────────
export function getNoteAccent(colorCode: string): string {
  return NOTE_COLORS.find((c) => c.value === colorCode)?.accent ?? "#10B981";
}

// ── Helper: strip HTML for note previews ─────────────
export function parseNotePreview(content: string): string {
  if (!content) return "";
  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === "object" && "text" in parsed) {
      return (parsed.text || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim().slice(0, 120);
    }
  } catch { /* old text format */ }
  return content.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim().slice(0, 120);
}
