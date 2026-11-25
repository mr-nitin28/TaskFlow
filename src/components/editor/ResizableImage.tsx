"use client";

import { NodeViewWrapper } from '@tiptap/react';
import type { NodeViewProps } from '@tiptap/react';
import { useCallback, useRef, useState } from 'react';
import { Trash2, GripVertical, AlignLeft, AlignCenter, AlignRight } from 'lucide-react';

// Corner positions for resize handles
const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;
type Corner = typeof CORNERS[number];

/**
 * Custom node view component for resizable images in TipTap editor.
 * Provides resize handles, alignment controls, delete, and drag-to-reposition.
 */
export default function ResizableImageComponent(props: NodeViewProps) {
    const { node, updateAttributes, deleteNode, selected } = props;
    const imgRef = useRef<HTMLImageElement>(null);
    const [isHovered, setIsHovered] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const startRef = useRef({ x: 0, w: 0 });

    const { src, alt, width, dataAlign } = node.attrs;
    const showControls = isHovered || selected || isResizing;
    const align: string = dataAlign || 'center';

    // Corner resize: maintains aspect ratio via horizontal delta
    const onResizeStart = useCallback((e: React.MouseEvent, corner: Corner) => {
        e.preventDefault();
        e.stopPropagation();
        setIsResizing(true);

        const img = imgRef.current;
        if (!img) return;

        startRef.current = {
            x: e.clientX,
            w: img.getBoundingClientRect().width,
        };

        const onMove = (ev: MouseEvent) => {
            const dx = ev.clientX - startRef.current.x;
            const sign = corner.includes('left') ? -1 : 1;
            const newW = Math.max(80, Math.min(startRef.current.w + dx * sign, 800));
            updateAttributes({ width: Math.round(newW) });
        };

        const onUp = () => {
            setIsResizing(false);
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
        };

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
    }, [updateAttributes]);

    // Set initial width on first load if not already set
    const onImgLoad = useCallback(() => {
        if (!width && imgRef.current) {
            const natural = imgRef.current.naturalWidth;
            updateAttributes({ width: Math.min(natural, 500) });
        }
    }, [width, updateAttributes]);

    const cursorFor = (c: Corner) =>
        c === 'top-left' || c === 'bottom-right' ? 'nwse-resize' : 'nesw-resize';

    return (
        <NodeViewWrapper
            as="div"
            style={{
                display: 'flex',
                justifyContent: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center',
                width: '100%',
                margin: '20px 0',
                userSelect: 'none',
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => { if (!isResizing) setIsHovered(false); }}
        >
            <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%' }}>
                {/* Floating toolbar: alignment, drag, delete */}
                {showControls && (
                    <div
                        style={{
                            position: 'absolute', top: -44, left: '50%', transform: 'translateX(-50%)',
                            display: 'flex', gap: 2, padding: '5px 6px',
                            background: '#1e293b', borderRadius: 10,
                            boxShadow: '0 8px 24px rgba(0,0,0,0.25)', zIndex: 50, whiteSpace: 'nowrap',
                        }}
                        onMouseDown={(e) => e.stopPropagation()}
                    >
                        {/* Drag handle for repositioning within editor */}
                        <div
                            data-drag-handle
                            style={{
                                padding: 5, borderRadius: 5, cursor: 'grab',
                                color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center',
                            }}
                            title="Drag to reposition"
                        >
                            <GripVertical size={14} />
                        </div>
                        <Sep />
                        <TBtn active={align === 'left'} onClick={() => updateAttributes({ dataAlign: 'left' })} title="Align left"><AlignLeft size={14} /></TBtn>
                        <TBtn active={align === 'center'} onClick={() => updateAttributes({ dataAlign: 'center' })} title="Align center"><AlignCenter size={14} /></TBtn>
                        <TBtn active={align === 'right'} onClick={() => updateAttributes({ dataAlign: 'right' })} title="Align right"><AlignRight size={14} /></TBtn>
                        <Sep />
                        <TBtn active={false} onClick={deleteNode} title="Delete image" danger><Trash2 size={14} /></TBtn>
                    </div>
                )}

                {/* The image element (native img required by TipTap NodeView for natural dimensions/drag resize) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    ref={imgRef}
                    src={src}
                    alt={alt || ''}
                    onLoad={onImgLoad}
                    draggable={false}
                    style={{
                        width: width ? `${width}px` : 'auto',
                        height: 'auto',
                        maxWidth: '100%',
                        borderRadius: 12,
                        display: 'block',
                        objectFit: 'contain',
                        background: '#f9fafb',
                        border: selected ? '2.5px solid #10b981' : '1.5px solid #e5e7ee',
                        boxShadow: selected ? '0 8px 28px rgba(16,185,129,0.25)' : '0 4px 16px rgba(0,0,0,0.06)',
                        transition: isResizing ? 'none' : 'border 0.2s, box-shadow 0.2s',
                        cursor: 'default',
                    }}
                />

                {/* Corner resize handles */}
                {showControls && CORNERS.map((corner) => (
                    <div
                        key={corner}
                        onMouseDown={(e) => onResizeStart(e, corner)}
                        style={{
                            position: 'absolute',
                            width: 14, height: 14,
                            background: '#10b981',
                            border: '2.5px solid #fff',
                            borderRadius: '50%',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                            zIndex: 30,
                            cursor: cursorFor(corner),
                            ...(corner.includes('top') ? { top: -7 } : { bottom: -7 }),
                            ...(corner.includes('left') ? { left: -7 } : { right: -7 }),
                        }}
                    />
                ))}

                {/* Size indicator while resizing */}
                {isResizing && width && (
                    <div style={{
                        position: 'absolute', bottom: 8, right: 8,
                        padding: '3px 8px', background: 'rgba(30,41,59,0.85)',
                        borderRadius: 6, fontSize: 11, fontWeight: 600, color: '#fff',
                        zIndex: 40, pointerEvents: 'none',
                    }}>
                        {width}px
                    </div>
                )}
            </div>
        </NodeViewWrapper>
    );
}

// Toolbar separator
function Sep() {
    return <div style={{ width: 1, background: 'rgba(255,255,255,0.15)', margin: '2px 3px' }} />;
}

// Toolbar button
function TBtn({ active, onClick, title, danger, children }: {
    active: boolean; onClick: () => void; title: string; danger?: boolean; children: React.ReactNode;
}) {
    return (
        <button onClick={onClick} title={title} style={{
            padding: 5, borderRadius: 6, border: 'none', cursor: 'pointer',
            background: active ? 'rgba(16,185,129,0.4)' : 'transparent',
            color: danger ? '#f87171' : active ? '#6ee7b7' : 'rgba(255,255,255,0.7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s',
        }}>
            {children}
        </button>
    );
}
