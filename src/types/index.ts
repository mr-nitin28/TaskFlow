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

export interface Note {
    id: string;
    uid: string;
    title: string;
    content: string; // We will store JSON stringified data here to avoid DB migration: { text: string, images: string[], links: {title, url}[], order: number }
    taskId?: string;
    color: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface RichNoteContent {
    text: string;
    images?: string[];
    links?: { title: string; url: string }[];
    order?: number;
}

export interface SheetColumn {
    key: string;
    name: string;
    type?: 'text' | 'number' | 'date' | 'select' | 'boolean';
    options?: string[]; // for select type
    width?: number;
}

export interface Sheet {
    id: string;
    uid: string;
    title: string;
    data: any[];       // Stored as JSONB array of objects
    columns: SheetColumn[]; // Stored as JSONB array of column objects
    color: string;
    createdAt: Date;
    updatedAt: Date;
}
