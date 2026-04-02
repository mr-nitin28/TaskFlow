import { RichNoteContent } from "@/types";

/** Safely parse note content JSON — handles both old text and new rich format */
export function parseContent(content: string): RichNoteContent {
  if (!content) return { text: "", images: [], links: [] };
  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === "object" && ("text" in parsed || "images" in parsed || "links" in parsed)) {
      return { text: parsed.text || "", images: parsed.images || [], links: parsed.links || [], order: parsed.order || 0 };
    }
  } catch { /* old text format */ }
  return { text: content, images: [], links: [] };
}

/** Serialize RichNoteContent to JSON string for storage */
export function stringifyContent(rich: RichNoteContent): string {
  return JSON.stringify(rich);
}
