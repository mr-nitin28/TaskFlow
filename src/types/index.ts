export interface Task {
    id: string;
    uid: string;
    title: string;
    description?: string;
    status: "todo" | "in-progress" | "done";
    priority: "low" | "medium" | "high";
    dueDate?: string;
    dueTime?: string;
    recurrence?: "none" | "daily" | "weekly" | "weekdays";
    order: number;
    teamId?: string;
    projectId?: string;
    assignedTo?: string;
    estimatedHours?: number;
    actualHours?: number;
    createdAt: Date;
    updatedAt: Date;
}

export type ProjectStatus = "active" | "planning" | "completed" | "on_hold";
export type InviteStatus = "pending" | "accepted" | "expired" | "cancelled";

export interface Project {
    id: string;
    teamId: string;
    name: string;
    description?: string;
    color: string;
    status: ProjectStatus;
    startDate: string;
    endDate?: string;
    createdBy?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface TeamInvitation {
    id: string;
    teamId: string;
    email: string;
    role: "leader" | "manager" | "member";
    token: string;
    status: InviteStatus;
    invitedBy: string;
    createdAt: Date;
    expiresAt: Date;
}

export interface WorkloadMetrics {
    userId: string;
    displayName: string;
    email: string;
    activeTaskCount: number;
    workloadIndex: number;
    saturationState: "underloaded" | "optimal" | "overloaded";
    onTimeCompletionRate: number;
}

export type NoteStatus = "active" | "archived" | "draft";

export interface Note {
    id: string;
    uid: string;
    title: string;
    content: string; // JSON stringified: { text: string, images: string[], links: {title, url}[], order: number }
    taskId?: string;
    color: string;
    status: NoteStatus;
    isPinned: boolean;
    isFavorite: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface RichNoteContent {
    text: string;
    images?: string[];
    links?: { title: string; url: string }[];
    order?: number;
}

export interface Credential {
    id: string;
    uid: string;
    platform: string;
    username: string;
    encryptedPassword?: string;
    rawPassword?: string; 
    url?: string;
    color?: string;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface Profile {
    id: string;
    displayName: string;
    email: string;
    jobTitle?: string;
    updatedAt: Date;
}

export interface Team {
    id: string;
    name: string;
    createdBy: string;
    createdAt: Date;
}

export interface TeamMember {
    id: string;
    teamId: string;
    userId: string;
    role: "leader" | "manager" | "member";
    joinedAt: Date;
    profile?: Profile;
}


