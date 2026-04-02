import Image from '@tiptap/extension-image';
import { ReactNodeViewRenderer } from '@tiptap/react';
import ResizableImageComponent from './ResizableImage';

/**
 * Custom resizable image extension for TipTap.
 * Extends the built-in Image extension with:
 * - width attribute for persisting resize state
 * - dataAlign attribute for left/center/right alignment
 * - Drag-to-reposition support
 * - Custom node view with resize handles and controls
 */
export const ResizableImage = Image.extend({
    draggable: true,

    addAttributes() {
        return {
            ...this.parent?.(),
            width: {
                default: null,
                parseHTML: (element: HTMLElement) => {
                    const attr = element.getAttribute('width');
                    if (attr) return parseInt(attr, 10) || null;
                    const style = element.style.width;
                    if (style) return parseInt(style, 10) || null;
                    return null;
                },
                renderHTML: (attributes: Record<string, unknown>) => {
                    if (!attributes.width) return {};
                    return { width: attributes.width };
                },
            },
            dataAlign: {
                default: 'center',
                parseHTML: (element: HTMLElement) => element.getAttribute('data-align') || 'center',
                renderHTML: (attributes: Record<string, unknown>) => {
                    if (!attributes.dataAlign) return {};
                    return { 'data-align': attributes.dataAlign };
                },
            },
        };
    },

    addNodeView() {
        return ReactNodeViewRenderer(ResizableImageComponent);
    },
});

export default ResizableImage;
