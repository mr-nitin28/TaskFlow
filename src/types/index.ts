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
    content: string;
    taskId?: string;
    color: string;
    createdAt: Date;
    updatedAt: Date;
}
