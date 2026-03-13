import * as z from "zod";

export const TaskSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title cannot exceed 100 characters"),
  description: z.string().optional(),
  status: z.enum(["todo", "in-progress", "done"]),
  priority: z.enum(["low", "medium", "high"]),
  dueDate: z.string().optional().nullable(),
  dueTime: z.string().optional().nullable(),
  recurrence: z.enum(["none", "daily", "weekly", "weekdays"]).optional().nullable(),
  order: z.number().int().optional(),
});

export type TaskFormValues = z.infer<typeof TaskSchema>;

export const NoteSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title cannot exceed 100 characters"),
  content: z.string().optional(),
  color: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, "Invalid color format").default("#ffffff"),
});

export type NoteFormValues = z.infer<typeof NoteSchema>;

export const SheetSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title cannot exceed 100 characters"),
  data: z.array(z.any()).default([]),
  columns: z.array(z.any()).default([]),
  color: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, "Invalid color format").default("#ffffff"),
});

export type SheetFormValues = z.infer<typeof SheetSchema>;
