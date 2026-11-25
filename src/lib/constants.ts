import {
  Circle,
  Clock,
  CheckCircle2,
  LayoutDashboard,
  CheckSquare,
  FileText,
  Settings,
  Key,
  Users,
  FolderKanban,
  ClipboardCheck,
  Bug,
  ShieldAlert,
} from "lucide-react";

// ── Task Status Configuration ────────────────────────
export const STATUS_CONFIG = {
  todo: { label: "To Do", color: "#7A4B85", bg: "bg-plum-50", icon: Circle },
  "in-progress": { label: "In Progress", color: "#CA5995", bg: "bg-[#FDF2F8]", icon: Clock },
  done: { label: "Done", color: "#5D1C6A", bg: "bg-[#FFF1D3]", icon: CheckCircle2 },
} as const;

// ── Task Priority Configuration ──────────────────────
export const PRIORITY_CONFIG = {
  low: { label: "Low", color: "#5D1C6A", bg: "bg-plum-50", border: "border-purple-200" },
  medium: { label: "Medium", color: "#CA5995", bg: "bg-[#FDF2F8]", border: "border-pink-200" },
  high: { label: "High", color: "#E11D48", bg: "bg-rose-50", border: "border-rose-200" },
} as const;

// ── Priority sort order ──────────────────────────────
export const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

// ── Note / Sheet Color Palette ───────────────────────
export const NOTE_COLORS = [
  { value: "#ffffff", label: "Pure White", accent: "#EFE4D6" },
  { value: "#fff1d3", label: "Warm Sand", accent: "#FFB090" },
  { value: "#fdf2f8", label: "Rose Orchid", accent: "#CA5995" },
  { value: "#f9f0fb", label: "Royal Plum", accent: "#5D1C6A" },
  { value: "#fff6f0", label: "Peach Coral", accent: "#FFB090" },
] as const;

// ── Note Status Configuration ────────────────────────
export const NOTE_STATUS_CONFIG = {
  active: { label: "Active", color: "#5D1C6A", bg: "rgba(93, 28, 106, 0.10)" },
  draft: { label: "Draft", color: "#CA5995", bg: "rgba(202, 89, 149, 0.10)" },
  archived: { label: "Archived", color: "#7A4B85", bg: "rgba(122, 75, 133, 0.10)" },
} as const;

// ── Navigation Items ─────────────────────────────────
export type NavSection = "workspace" | "quality" | "organization";

export const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard", color: "#5D1C6A", section: "workspace" as const },
  { icon: FolderKanban, label: "Projects", href: "/dashboard/projects", color: "#CA5995", section: "workspace" as const },
  { icon: CheckSquare, label: "Tasks", href: "/dashboard/tasks", color: "#5D1C6A", section: "workspace" as const },
  { icon: FileText, label: "Notes", href: "/dashboard/notes", color: "#CA5995", section: "workspace" as const },
  { icon: Key, label: "Credentials", href: "/dashboard/credentials", color: "#5D1C6A", section: "workspace" as const },
  { icon: ClipboardCheck, label: "Test Cases", href: "/dashboard/test-cases", color: "#5D1C6A", section: "quality" as const },
  { icon: Bug, label: "Bug Reports", href: "/dashboard/bugs", color: "#CA5995", section: "quality" as const },
  { icon: ShieldAlert, label: "Risk Desk", href: "/dashboard/risks", color: "#5D1C6A", section: "quality" as const },
  { icon: Users, label: "Teams", href: "/dashboard/teams", color: "#CA5995", section: "organization" as const },
  { icon: Settings, label: "Settings", href: "/dashboard/settings", color: "#7A4B85", section: "organization" as const },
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
