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
    createdAt: Date;
    updatedAt: Date;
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
    // We can also let the UI decipher it as rawPassword for edit/view in state, but never stored raw
    rawPassword?: string; 
    url?: string;
    color?: string;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}
