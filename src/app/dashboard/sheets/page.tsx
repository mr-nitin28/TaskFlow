"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Plus, Trash2, Search, X, Loader2, Clock, Edit3, Sparkles, Grid as GridIcon, Check, RowsIcon, ColumnsIcon, Download, Maximize2, Minimize2, Minus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Sheet } from "@/types";
import { AnimatePresence, motion } from "framer-motion";
import { format } from "date-fns";
import { useIsMobile, useIsTablet } from "@/hooks/useMediaQuery";

import { DataGrid, RenderEditCellProps } from 'react-data-grid';
import 'react-data-grid/lib/styles.css';

// Custom Text Editor for react-data-grid cell editing
function TextEditor({ row, column, onRowChange, onClose }: RenderEditCellProps<any>) {
    return (
        <input
            autoFocus
            style={{
                width: '100%', height: '100%', border: 'none', outline: 'none',
                padding: '0 12px', background: '#fff', fontFamily: 'inherit',
                fontSize: 14, color: '#1e293b',
            }}
            value={row[column.key as keyof typeof row] as string || ''}
            onChange={(e) => onRowChange({ ...row, [column.key]: e.target.value })}
            onBlur={() => onClose(true, false)}
            onKeyDown={(e) => {
                if (e.key === 'Enter') { onClose(true, false); }
                if (e.key === 'Escape') { onClose(false, false); }
            }}
        />
    );
}

const COLORS = [
    { value: "#ffffff", label: "White", accent: "#e5e7ee" },
    { value: "#fef3c7", label: "Amber", accent: "#f59e0b" },
    { value: "#dbeafe", label: "Sky", accent: "#3b82f6" },
    { value: "#dcfce7", label: "Emerald", accent: "#10b981" },
    { value: "#fce7f3", label: "Rose", accent: "#ec4899" },
    { value: "#ede9fe", label: "Violet", accent: "#8b5cf6" },
    { value: "#ffedd5", label: "Orange", accent: "#f97316" },
];

const card: React.CSSProperties = {
    background: "#ffffff",
    border: "1.5px solid #e5e7ee",
    borderRadius: 16,
    boxShadow: "0 1px 4px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)",
};

const inputStyle: React.CSSProperties = {
    width: "100%", padding: "14px 16px", fontSize: 15, fontWeight: 500,
    border: "1.5px solid #e5e7ee", borderRadius: 12,
    background: "#ffffff", color: "#1e2330", outline: "none",
    fontFamily: "'Inter', system-ui, sans-serif", transition: "all 0.2s ease"
};

// ───── Context Menu Component (Google Sheets style) ─────
interface ContextMenuState {
    x: number;
    y: number;
    type: 'row' | 'column' | 'cell';
    rowIdx?: number;
    colKey?: string;
    colName?: string;
}

function ContextMenu({ menu, onClose, onAction }: {
    menu: ContextMenuState;
    onClose: () => void;
    onAction: (action: string, payload?: any) => void;
}) {
    const menuRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [onClose]);

    const itemStyle: React.CSSProperties = {
        padding: '8px 16px', cursor: 'pointer', fontSize: 13, fontWeight: 500,
        color: '#334155', display: 'flex', alignItems: 'center', gap: 8,
        transition: 'background 0.1s', borderRadius: 6, margin: '1px 4px',
        fontFamily: "'Inter', system-ui, sans-serif",
    };
    const dangerStyle: React.CSSProperties = { ...itemStyle, color: '#ef4444' };
    const sepStyle: React.CSSProperties = { height: 1, background: '#f1f5f9', margin: '4px 8px' };

    return (
        <div
            ref={menuRef}
            style={{
                position: 'fixed', left: menu.x, top: menu.y, zIndex: 9999,
                background: '#fff', borderRadius: 10, padding: '6px 0',
                border: '1px solid #e2e8f0',
                boxShadow: '0 8px 30px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)',
                minWidth: 180, animation: 'fadeIn 0.12s ease',
            }}
        >
            {menu.type === 'row' && (
                <>
                    <div style={itemStyle} onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} onClick={() => { onAction('insertRowAbove', menu.rowIdx); onClose(); }}>
                        <Plus size={14} /> Insert row above
                    </div>
                    <div style={itemStyle} onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} onClick={() => { onAction('insertRowBelow', menu.rowIdx); onClose(); }}>
                        <Plus size={14} /> Insert row below
                    </div>
                    <div style={sepStyle} />
                    <div style={dangerStyle} onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.06)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} onClick={() => { onAction('deleteRow', menu.rowIdx); onClose(); }}>
                        <Trash2 size={14} /> Delete row {(menu.rowIdx ?? 0) + 1}
                    </div>
                </>
            )}
            {menu.type === 'column' && (
                <>
                    <div style={itemStyle} onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} onClick={() => { onAction('renameColumn', menu.colKey); onClose(); }}>
                        <Edit3 size={14} /> Rename "{menu.colName}"
                    </div>
                    <div style={sepStyle} />
                    <div style={itemStyle} onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} onClick={() => { onAction('insertColumnLeft', menu.colKey); onClose(); }}>
                        <Plus size={14} /> Insert column left
                    </div>
                    <div style={itemStyle} onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} onClick={() => { onAction('insertColumnRight', menu.colKey); onClose(); }}>
                        <Plus size={14} /> Insert column right
                    </div>
                    <div style={sepStyle} />
                    <div style={dangerStyle} onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.06)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} onClick={() => { onAction('deleteColumn', menu.colKey); onClose(); }}>
                        <Trash2 size={14} /> Delete column
                    </div>
                </>
            )}
            {menu.type === 'cell' && (
                <>
                    <div style={itemStyle} onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} onClick={() => { onAction('insertRowAbove', menu.rowIdx); onClose(); }}>
                        <Plus size={14} /> Insert row above
                    </div>
                    <div style={itemStyle} onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} onClick={() => { onAction('insertRowBelow', menu.rowIdx); onClose(); }}>
                        <Plus size={14} /> Insert row below
                    </div>
                    <div style={sepStyle} />
                    <div style={dangerStyle} onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.06)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} onClick={() => { onAction('deleteRow', menu.rowIdx); onClose(); }}>
                        <Trash2 size={14} /> Delete row {(menu.rowIdx ?? 0) + 1}
                    </div>
                    {menu.colKey && menu.colKey !== 'id' && (
                        <>
                            <div style={sepStyle} />
                            <div style={dangerStyle} onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.06)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} onClick={() => { onAction('deleteColumn', menu.colKey); onClose(); }}>
                                <Trash2 size={14} /> Delete column
                            </div>
                        </>
                    )}
                </>
            )}
        </div>
    );
}

// ───── Main Component ─────
export default function SheetsPage() {
    const { user } = useAuth();
    const isMobile = useIsMobile();
    const isTablet = useIsTablet();

    const { sheets, loading, createSheet, updateSheet, updateSheetOptimistic, deleteSheet } = useData();
    const [search, setSearch] = useState("");
    const [selected, setSelected] = useState<Sheet | null>(null);
    const [saving, setSaving] = useState(false);
    const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
    const [isExpanded, setIsExpanded] = useState(false);

    // Context menu state (Google Sheets-style right-click)
    const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

    // Inline column rename state
    const [editingColumnKey, setEditingColumnKey] = useState<string | null>(null);
    const [editingColumnName, setEditingColumnName] = useState("");

    // Delete confirmation for sheets list
    const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

    // Create new sheet state
    const [showNew, setShowNew] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newColor, setNewColor] = useState("#ffffff");

    // Grid State — stored as raw data (no render functions)
    const [gridRows, setGridRows] = useState<any[]>([]);
    const [rawColumns, setRawColumns] = useState<any[]>([]);

    const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);
    const autoSaveStatusTimer = useRef<NodeJS.Timeout | null>(null);

    // Refs for stable closure access in callbacks
    const gridRowsRef = useRef(gridRows);
    const rawColumnsRef = useRef(rawColumns);
    useEffect(() => { gridRowsRef.current = gridRows; }, [gridRows]);
    useEffect(() => { rawColumnsRef.current = rawColumns; }, [rawColumns]);

    // Initial setup of default grid columns
    const initialColumns = [
        { key: 'id', name: '#', width: 55, frozen: true, resizable: false },
        { key: 'col1', name: 'Column 1', minWidth: 120, resizable: true },
        { key: 'col2', name: 'Column 2', minWidth: 120, resizable: true },
        { key: 'col3', name: 'Column 3', minWidth: 120, resizable: true }
    ];

    const initialRows = [
        { id: 1, col1: '', col2: '', col3: '' },
        { id: 2, col1: '', col2: '', col3: '' },
        { id: 3, col1: '', col2: '', col3: '' },
    ];

    const handleCreate = async () => {
        if (!newTitle.trim()) return;
        setSaving(true);
        await createSheet({
            title: newTitle.trim(),
            color: newColor,
            columns: initialColumns,
            data: initialRows
        });
        setNewTitle("");
        setNewColor("#ffffff");
        setShowNew(false);
        setSaving(false);
    };

    const handleDelete = async (id: string) => {
        await deleteSheet(id);
        if (selected?.id === id) {
            setSelected(null);
        }
        setDeleteConfirmId(null);
    };

    // ───── Build display columns with renderEditCell + renderHeaderCell ─────
    // This is called on every render that needs columns — NOT stored in state
    // to avoid stale closure issues
    const getDisplayColumns = useCallback(() => {
        // Preserve user-defined insertion order — no alphabetical sort
        // The 'id' column is always first by convention (set in initialColumns)
        return rawColumns.map((c: any) => ({
            ...c,
            minWidth: c.key === 'id' ? 55 : (c.minWidth || 120),
            renderEditCell: c.key !== 'id' ? TextEditor : undefined,
            resizable: c.key !== 'id',
            renderHeaderCell: c.key !== 'id' ? () => {
                if (editingColumnKey === c.key) {
                    return (
                        <input
                            autoFocus
                            value={editingColumnName}
                            onChange={(e) => setEditingColumnName(e.target.value)}
                            onBlur={() => {
                                const trimmed = editingColumnName.trim();
                                // Validate column name: alphanumeric with basic chars, avoid empty
                                const isValid = trimmed.length > 0 && trimmed.length <= 40 && /^[a-zA-Z0-9\s_\-&()]+$/.test(trimmed);
                                if (isValid) {
                                    const newCols = rawColumnsRef.current.map(col =>
                                        col.key === editingColumnKey ? { ...col, name: trimmed } : col
                                    );
                                    setRawColumns(newCols);
                                    triggerAutoSave(gridRowsRef.current, newCols);
                                }
                                setEditingColumnKey(null);
                                setEditingColumnName("");
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    (e.target as HTMLInputElement).blur();
                                }
                                if (e.key === 'Escape') {
                                    setEditingColumnKey(null);
                                    setEditingColumnName("");
                                }
                            }}
                            style={{
                                width: '100%', border: 'none', outline: 'none',
                                background: 'rgba(236,72,153,0.08)', borderRadius: 4,
                                padding: '2px 6px', fontSize: 13, fontWeight: 700,
                                color: '#1e293b', fontFamily: 'inherit',
                            }}
                            onClick={(e) => e.stopPropagation()}
                        />
                    );
                }
                return (
                    <div
                        style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            width: '100%', gap: 4, cursor: 'default',
                        }}
                        onDoubleClick={() => {
                            setEditingColumnKey(c.key);
                            setEditingColumnName(c.name);
                        }}
                        onContextMenu={(e) => {
                            e.preventDefault();
                            setContextMenu({ x: e.clientX, y: e.clientY, type: 'column', colKey: c.key, colName: c.name });
                        }}
                        title="Double-click to rename • Right-click for options"
                    >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 700, color: '#1e293b', fontSize: 13 }}>
                            {c.name}
                        </span>
                    </div>
                );
            } : undefined,
        }));
    }, [rawColumns, editingColumnKey, editingColumnName]);

    // ───── Load grid data when a sheet is selected ─────
    useEffect(() => {
        if (selected) {
            setRawColumns(selected.columns);
            setGridRows(selected.data);
        } else {
            setRawColumns([]);
            setGridRows([]);
        }
        setEditingColumnKey(null);
        setEditingColumnName("");
        setContextMenu(null);
    }, [selected?.id]);

    // ───── Auto-Save Logic ─────
    const triggerAutoSave = (updatedRows: any[], updatedColumns: any[]) => {
        if (!selected) return;

        updateSheetOptimistic(selected.id, { data: updatedRows, columns: updatedColumns });
        setSelected(prev => prev ? { ...prev, data: updatedRows, columns: updatedColumns } : prev);

        setAutoSaveStatus('saving');
        if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
        if (autoSaveStatusTimer.current) clearTimeout(autoSaveStatusTimer.current);

        autoSaveTimer.current = setTimeout(async () => {
            await updateSheet(selected.id, { data: updatedRows, columns: updatedColumns });
            setAutoSaveStatus('saved');
            autoSaveStatusTimer.current = setTimeout(() => setAutoSaveStatus('idle'), 2000);
        }, 1200);
    };

    const handleRowsChange = (rows: any[]) => {
        setGridRows(rows);
        triggerAutoSave(rows, rawColumnsRef.current);
    };

    // ───── Row Operations ─────
    const addRow = () => {
        const newRow: any = { id: gridRows.length + 1 };
        rawColumns.forEach(c => {
            if (c.key !== 'id') newRow[c.key] = '';
        });
        const newRows = [...gridRows, newRow];
        setGridRows(newRows);
        triggerAutoSave(newRows, rawColumns);
    };

    const insertRowAt = (idx: number) => {
        const newRow: any = { id: idx + 1 };
        rawColumns.forEach(c => {
            if (c.key !== 'id') newRow[c.key] = '';
        });
        const newRows = [...gridRows];
        newRows.splice(idx, 0, newRow);
        const reindexed = newRows.map((r, i) => ({ ...r, id: i + 1 }));
        setGridRows(reindexed);
        triggerAutoSave(reindexed, rawColumns);
    };

    const deleteRow = (rowIdx: number) => {
        if (gridRows.length <= 1) return; // Keep at least 1 row
        const newRows = gridRows.filter((_, i) => i !== rowIdx).map((r, i) => ({ ...r, id: i + 1 }));
        setGridRows(newRows);
        triggerAutoSave(newRows, rawColumns);
    };

    // ───── Column Operations ─────
    const addColumn = () => {
        const colCount = rawColumns.filter(c => c.key !== 'id').length;
        const newColKey = `col${Date.now()}`;
        const newCols = [...rawColumns, { key: newColKey, name: `Column ${colCount + 1}`, minWidth: 120, resizable: true }];
        const newRows = gridRows.map(r => ({ ...r, [newColKey]: '' } as any));
        setRawColumns(newCols);
        setGridRows(newRows);
        triggerAutoSave(newRows, newCols);
    };

    const insertColumnAt = (refKey: string, position: 'left' | 'right') => {
        const idx = rawColumns.findIndex(c => c.key === refKey);
        if (idx === -1) return;
        const insertIdx = position === 'left' ? idx : idx + 1;
        const newColKey = `col${Date.now()}`;
        const existingDataCols = rawColumns.filter(c => c.key !== 'id').length;
        const newCol = { key: newColKey, name: `Column ${existingDataCols + 1}`, minWidth: 120, resizable: true };
        const newCols = [...rawColumns];
        newCols.splice(insertIdx, 0, newCol);
        const newRows = gridRows.map(r => ({ ...r, [newColKey]: '' }));
        setRawColumns(newCols);
        setGridRows(newRows);
        triggerAutoSave(newRows, newCols);
    };

    const deleteColumn = (colKey: string) => {
        if (colKey === 'id') return;
        const dataCols = rawColumns.filter(c => c.key !== 'id');
        if (dataCols.length <= 1) return; // Keep at least 1 data column
        const newCols = rawColumns.filter(c => c.key !== colKey);
        const newRows = gridRows.map(r => {
            const copy = { ...r };
            delete copy[colKey];
            return copy;
        });
        setRawColumns(newCols);
        setGridRows(newRows);
        triggerAutoSave(newRows, newCols);
    };

    // ───── Context Menu Action Handler ─────
    const handleContextAction = useCallback((action: string, payload?: any) => {
        switch (action) {
            case 'insertRowAbove':
                insertRowAt(payload as number);
                break;
            case 'insertRowBelow':
                insertRowAt((payload as number) + 1);
                break;
            case 'deleteRow':
                deleteRow(payload as number);
                break;
            case 'renameColumn':
                const col = rawColumns.find(c => c.key === payload);
                if (col) {
                    setEditingColumnKey(col.key);
                    setEditingColumnName(col.name);
                }
                break;
            case 'insertColumnLeft':
                insertColumnAt(payload as string, 'left');
                break;
            case 'insertColumnRight':
                insertColumnAt(payload as string, 'right');
                break;
            case 'deleteColumn':
                deleteColumn(payload as string);
                break;
        }
    }, [gridRows, rawColumns]);

    const handleTitleChange = (title: string) => {
        if (!selected) return;
        setSelected(prev => prev ? { ...prev, title } : prev);

        setAutoSaveStatus('saving');
        if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
        if (autoSaveStatusTimer.current) clearTimeout(autoSaveStatusTimer.current);

        autoSaveTimer.current = setTimeout(async () => {
            updateSheetOptimistic(selected.id, { title });
            await updateSheet(selected.id, { title });
            setAutoSaveStatus('saved');
            autoSaveStatusTimer.current = setTimeout(() => setAutoSaveStatus('idle'), 2000);
        }, 1200);
    };

    const handleColorChange = (color: string) => {
        if (!selected) return;
        setSelected(prev => prev ? { ...prev, color } : prev);
        updateSheetOptimistic(selected.id, { color });

        if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
        autoSaveTimer.current = setTimeout(async () => {
            await updateSheet(selected.id, { color });
        }, 1200);
    };

    // Export to CSV
    const exportToCSV = () => {
        if (!selected || gridRows.length === 0) return;
        const headers = rawColumns.filter(c => c.key !== 'id').map(c => c.name);
        const csvContent = [
            headers.join(','),
            ...gridRows.map(row => rawColumns.filter(c => c.key !== 'id').map(c => `"${(row[c.key] || '').toString().replace(/"/g, '""')}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${selected.title}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const filtered = sheets.filter((s) => s.title.toLowerCase().includes(search.toLowerCase()));
    const colorForSheet = (colorCode: string) => COLORS.find(c => c.value === colorCode) || COLORS[0];

    // Prevent body scroll when mobile editor is open
    useEffect(() => {
        if (isMobile && selected) {
            document.body.style.overflow = "hidden";
            return () => { document.body.style.overflow = ""; };
        }
    }, [isMobile, selected]);

    // Close context menu on Escape
    useEffect(() => {
        if (!contextMenu) return;
        const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setContextMenu(null); };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, [contextMenu]);

    // Get display columns (with render functions) on every render
    const displayColumns = getDisplayColumns();

    // Handle right-click on the DataGrid area
    const handleGridContextMenu = (e: React.MouseEvent) => {
        // Find the cell element from the click target
        const cell = (e.target as HTMLElement).closest('.rdg-cell') as HTMLElement;
        if (!cell) return;

        const row = cell.closest('.rdg-row') as HTMLElement;
        const isHeaderRow = cell.closest('.rdg-header-row');

        // Map aria-colindex to displayed column order (displayColumns matches rawColumns after sort removal)
        const ariaColIdx = cell.getAttribute('aria-colindex');
        const colIdx = ariaColIdx ? parseInt(ariaColIdx, 10) - 1 : -1;
        const col = colIdx >= 0 && colIdx < displayColumns.length ? displayColumns[colIdx] : undefined;
        const colKey = col?.key;
        const colName = col?.name;

        if (isHeaderRow && colKey && colKey !== 'id') {
            e.preventDefault();
            setContextMenu({ x: e.clientX, y: e.clientY, type: 'column', colKey, colName });
            return;
        }

        if (row && !isHeaderRow) {
            const ariaRowIdx = row.getAttribute('aria-rowindex');
            // aria-rowindex is 2-based (1 = header, 2 = first data row)
            const rowIdx = ariaRowIdx ? parseInt(ariaRowIdx, 10) - 2 : -1;
            if (rowIdx >= 0 && rowIdx < gridRows.length) {
                e.preventDefault();
                setContextMenu({ x: e.clientX, y: e.clientY, type: 'cell', rowIdx, colKey, colName });
            }
        }
    };

    return (
        <div style={{
            maxWidth: isExpanded ? '100%' : (selected ? '100%' : 900),
            margin: "0 auto",
            transition: "max-width 0.3s ease",
            width: "100%",
            boxSizing: 'border-box'
        }}>
            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
                
                /* Data-grid custom premium styling */
                .rdg {
                   border: none !important;
                   background-color: transparent;
                   border-radius: 12px;
                   font-family: 'Inter', system-ui, sans-serif;
                   --rdg-border-color: #e2e8f0;
                   --rdg-row-hover-background-color: #f8fafc;
                   --rdg-selection-color: #ec4899;
                   --rdg-header-background-color: #f8fafc;
                   --rdg-color: #1e293b;
                   box-shadow: none;
                   /* Let react-data-grid handle its own scroll virtualization */
                }
                .rdg-header-row {
                   font-weight: 700;
                   color: #1e293b;
                   font-size: 13px;
                   text-transform: none;
                   letter-spacing: 0.01em;
                   background: #f8fafc;
                }
                .rdg-row {
                   transition: background-color 0.15s ease;
                }
                .rdg-row:hover {
                   background: #f8fafc !important;
                }
                .rdg-cell {
                   border-right: 1px solid #f1f5f9 !important;
                   border-bottom: 1px solid #f1f5f9 !important;
                   padding: 0 12px;
                   display: flex;
                   align-items: center;
                   font-size: 14px;
                   color: #334155;
                   transition: box-shadow 0.15s ease;
                }
                .rdg-header-row .rdg-cell {
                   border-right: 1px solid #e2e8f0 !important;
                   border-bottom: 1px solid #e2e8f0 !important;
                }
                .rdg-cell[aria-selected="true"] {
                    box-shadow: inset 0 0 0 2px var(--rdg-selection-color);
                    background: rgba(236, 72, 153, 0.03);
                }
                
                /* Smooth touch scroll for the grid */
                .sheet-grid-container {
                    -webkit-overflow-scrolling: touch;
                    overscroll-behavior: contain;
                }
                
                @media (max-width: 768px) {
                   .rdg { font-size: 14px; }
                   .rdg-cell { padding: 0 8px; }
                }
            `}</style>

            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: isMobile ? "stretch" : "center", marginBottom: isMobile ? 20 : 32, flexDirection: isMobile ? "column" : "row", gap: isMobile ? 14 : 0 }}>
                <div>
                    <div style={{ display: "flex", alignItems: "center", gap: isMobile ? 10 : 12, marginBottom: 8 }}>
                        <div style={{
                            width: isMobile ? 34 : 42, height: isMobile ? 34 : 42, borderRadius: isMobile ? 10 : 14,
                            background: "linear-gradient(135deg, #ec4899 0%, #d946ef 100%)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            boxShadow: "0 4px 14px rgba(236,72,153,0.35)"
                        }}>
                            <GridIcon size={isMobile ? 16 : 20} color="#fff" />
                        </div>
                        <h1 style={{ fontSize: isMobile ? 22 : 32, fontWeight: 900, color: "#1e2330", letterSpacing: "-0.03em", lineHeight: 1 }}>Sheets</h1>
                    </div>
                    <p style={{ fontSize: isMobile ? 12 : 14, color: "#8b919e", paddingLeft: isMobile ? 44 : 54 }}>{sheets.length} sheet{sheets.length !== 1 ? 's' : ''} • {filtered.length} visible</p>
                </div>
                <button onClick={() => setShowNew(!showNew)} style={{
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    gap: 10, padding: isMobile ? "10px 0" : "14px 28px",
                    borderRadius: 14, border: "none", cursor: "pointer", fontWeight: 700,
                    fontSize: isMobile ? 13 : 15, width: isMobile ? "100%" : "auto",
                    background: "linear-gradient(135deg, #ec4899 0%, #d946ef 100%)", color: "#fff",
                    boxShadow: "0 6px 20px rgba(236,72,153,0.35)", fontFamily: "'Inter', sans-serif",
                    transition: "all 0.2s ease"
                }}>
                    <Plus size={19} /> New Sheet
                </button>
            </div>

            {/* Guest Banner */}
            {!user && sheets.length > 0 && (
                <div style={{ ...card, padding: "16px 22px", marginBottom: 24, borderLeft: "4px solid #ec4899", display: "flex", alignItems: "center", gap: 12 }}>
                    <Sparkles size={18} color="#ec4899" />
                    <span style={{ fontSize: 14, color: "#6b7280", fontWeight: 500 }}>
                        Temporary session. <a href="/signup" style={{ color: "#ec4899", fontWeight: 700, textDecoration: "none" }}>Sign up</a> for cloud sync and permanent storage.
                    </span>
                </div>
            )}

            {/* Create Form */}
            <AnimatePresence>
                {showNew && (
                    <motion.div initial={{ opacity: 0, y: -20, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, y: -20, height: 0 }} style={{ overflow: "hidden", marginBottom: isMobile ? 18 : 28 }}>
                        <div style={{ ...card, padding: isMobile ? 18 : 32, background: "#ffffff" }}>
                            <h3 style={{ fontSize: isMobile ? 17 : 20, fontWeight: 800, color: "#1e2330", marginBottom: isMobile ? 16 : 24, display: "flex", alignItems: "center", gap: 10 }}>
                                <Sparkles size={isMobile ? 18 : 22} color="#ec4899" /> Create New Sheet
                            </h3>
                            <div style={{ display: "grid", gap: isMobile ? 14 : 20 }}>
                                <div>
                                    <label style={{ fontSize: 12, fontWeight: 700, color: "#8b919e", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, display: "block" }}>Title</label>
                                    <input
                                        style={{ ...inputStyle, fontSize: isMobile ? 15 : 18, fontWeight: 700, padding: isMobile ? "12px 14px" : "16px 18px" }}
                                        placeholder="Name your sheet..."
                                        value={newTitle}
                                        onChange={(e) => setNewTitle(e.target.value)}
                                        onKeyDown={(e) => { if (e.key === 'Enter') handleCreate(); }}
                                        autoFocus
                                    />
                                </div>
                                <div>
                                    <label style={{ fontSize: 12, fontWeight: 700, color: "#8b919e", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, display: "block" }}>Color Theme</label>
                                    <div style={{ display: "flex", gap: isMobile ? 8 : 12, flexWrap: "wrap" }}>
                                        {COLORS.map((c) => (
                                            <button key={c.value} onClick={() => setNewColor(c.value)} title={c.label} style={{
                                                width: isMobile ? 32 : 40, height: isMobile ? 32 : 40, borderRadius: isMobile ? 8 : 10, border: newColor === c.value ? "3px solid #ec4899" : "2px solid #e5e7ee",
                                                background: c.value === "#ffffff" ? "linear-gradient(135deg, #ffffff, #f9fafb)" : c.value, cursor: "pointer", transition: "all 0.2s ease",
                                                boxShadow: newColor === c.value ? "0 0 0 4px rgba(236,72,153,0.15)" : "0 2px 4px rgba(0,0,0,0.05)",
                                                transform: newColor === c.value ? "scale(1.1)" : "scale(1)", flexShrink: 0,
                                            }} />
                                        ))}
                                    </div>
                                </div>
                                <div style={{ display: "flex", gap: 12, justifyContent: isMobile ? "stretch" : "flex-end", marginTop: 8, paddingTop: 12, borderTop: "1px solid #f3f4f6", flexDirection: isMobile ? "column-reverse" : "row" }}>
                                    <button onClick={() => { setShowNew(false); setNewTitle(""); }} style={{ padding: "12px 24px", borderRadius: 12, border: "2px solid #e5e7ee", background: "transparent", cursor: "pointer", fontWeight: 600, fontSize: 14, color: "#5a6170", fontFamily: "'Inter', sans-serif", width: isMobile ? "100%" : "auto" }}>Cancel</button>
                                    <button onClick={handleCreate} disabled={saving || !newTitle.trim()} style={{
                                        padding: "12px 32px", borderRadius: 12, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 14,
                                        background: "linear-gradient(135deg, #ec4899, #d946ef)", color: "#fff",
                                        boxShadow: "0 4px 14px rgba(236,72,153,0.3)", opacity: saving || !newTitle.trim() ? 0.6 : 1, transition: "all 0.2s ease", fontFamily: "'Inter', sans-serif",
                                        width: isMobile ? "100%" : "auto"
                                    }}>
                                        {saving ? "Creating..." : "Create Sheet"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Content Area */}
            {loading ? (
                <div style={{ display: "flex", justifyContent: "center", alignItems: "center", padding: 100 }}>
                    <Loader2 size={40} color="#ec4899" style={{ animation: "spin 1s linear infinite" }} />
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: (selected && !isMobile && !isTablet && !isExpanded) ? "320px 1fr" : "1fr", gap: isMobile ? 14 : 28, alignItems: "start" }}>

                    {/* Sheets List Column — hidden when expanded */}
                    <div style={{ display: (isMobile && selected) || (isExpanded && selected) ? "none" : "flex", flexDirection: "column", gap: 18 }}>
                        <div style={{ position: "relative" }}>
                            <Search size={17} style={{ position: "absolute", left: 18, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                            <input style={{ ...inputStyle, paddingLeft: 48, borderRadius: 14, boxShadow: "0 2px 10px rgba(0,0,0,0.04)" }} placeholder="Search sheets..." value={search} onChange={(e) => setSearch(e.target.value)} />
                        </div>

                        {filtered.length === 0 ? (
                            <div style={{ ...card, padding: isMobile ? "50px 18px" : "80px 24px", textAlign: "center", background: "#fff" }}>
                                <div style={{ width: isMobile ? 56 : 72, height: isMobile ? 56 : 72, borderRadius: isMobile ? 16 : 20, margin: "0 auto 20px", background: "linear-gradient(135deg, #fce7f3, #fdf2f8)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    <GridIcon size={isMobile ? 24 : 32} color="#ec4899" />
                                </div>
                                <h3 style={{ fontSize: isMobile ? 16 : 18, fontWeight: 700, color: "#1e2330", marginBottom: 8 }}>No sheets yet</h3>
                                <p style={{ fontSize: isMobile ? 13 : 14, color: "#8b919e", lineHeight: 1.6 }}>Create your first spreadsheet to manage structured data.</p>
                            </div>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: isMobile ? 10 : 12 }}>
                                {filtered.map((sheet) => {
                                    const isSelected = selected?.id === sheet.id;
                                    const colorInfo = colorForSheet(sheet.color);
                                    return (
                                        <motion.div key={sheet.id}
                                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                                            whileHover={isMobile ? {} : { scale: 1.015, boxShadow: "0 8px 30px rgba(0,0,0,0.08)" }}
                                            style={{
                                                background: isSelected ? "rgba(253, 242, 248, 0.5)" : "#ffffff",
                                                borderTop: `1.5px solid ${isSelected ? "#fbcfe8" : "#e5e7ee"}`,
                                                borderRight: `1.5px solid ${isSelected ? "#fbcfe8" : "#e5e7ee"}`,
                                                borderBottom: `1.5px solid ${isSelected ? "#fbcfe8" : "#e5e7ee"}`,
                                                borderLeft: `${isMobile ? "4px" : "5px"} solid ${sheet.color === "#ffffff" ? "#cbd5e1" : colorInfo.accent}`,
                                                borderRadius: isMobile ? 14 : 16,
                                                boxShadow: isSelected ? "0 4px 20px rgba(236,72,153,0.1)" : "0 1px 4px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)",
                                                padding: 0, cursor: "pointer", position: "relative", overflow: "hidden",
                                                transition: "all 0.2s ease"
                                            }}
                                            onClick={() => { setSelected(sheet); }}
                                        >
                                            <div style={{ padding: isMobile ? "14px 16px" : "18px 20px" }}>
                                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 8 }}>
                                                    <h3 style={{ fontWeight: 800, fontSize: isMobile ? 15 : 17, color: "#1e2330", lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{sheet.title}</h3>
                                                    {deleteConfirmId === sheet.id ? (
                                                        <div style={{ display: "flex", gap: 4 }}>
                                                            <button onClick={(e) => { e.stopPropagation(); handleDelete(sheet.id); }} style={{ background: "#ef4444", border: "none", cursor: "pointer", color: "#fff", padding: "4px 10px", borderRadius: 6, fontSize: 11, fontWeight: 700 }}>Delete</button>
                                                            <button onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(null); }} style={{ background: "#f3f4f6", border: "none", cursor: "pointer", color: "#6b7280", padding: "4px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600 }}>Cancel</button>
                                                        </div>
                                                    ) : (
                                                        <button onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(sheet.id); }} style={{ background: "rgba(239, 68, 68, 0.08)", border: "none", cursor: "pointer", color: "#ef4444", padding: 7, borderRadius: 8, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}>
                                                            <Trash2 size={15} />
                                                        </button>
                                                    )}
                                                </div>

                                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12, paddingTop: 12, borderTop: "1px solid #f3f4f6" }}>
                                                    <div style={{ fontSize: 11, color: "#9ca3af", display: "flex", alignItems: "center", gap: 5 }}>
                                                        <Clock size={11} />
                                                        {format(sheet.updatedAt, "MMM d, h:mm a")}
                                                    </div>
                                                    <div style={{ display: "flex", gap: 8, fontSize: 11, fontWeight: 600, color: "#6b7280" }}>
                                                        <span>{sheet.data.length} rows</span>
                                                        <span>•</span>
                                                        <span>{(sheet.columns?.length || 1) - 1} cols</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Sheet Detail / Grid Column */}
                    {selected && (
                        <motion.div
                            initial={{ opacity: 0, x: isMobile ? 0 : 20, y: isMobile ? 20 : 0 }}
                            animate={{ opacity: 1, x: 0, y: 0 }}
                            transition={{ duration: 0.25 }}
                            style={isMobile ? {
                                position: "fixed", inset: 0, zIndex: 100,
                                background: "rgba(0,0,0,0.5)", display: "flex",
                                flexDirection: "column",
                                backdropFilter: "blur(4px)",
                            } : isExpanded ? {
                                position: "fixed", inset: 0, zIndex: 100,
                                background: "linear-gradient(180deg, #f0f1f3 0%, #e8e9ec 100%)",
                                display: "flex", flexDirection: "column",
                            } : {}}
                            onClick={isMobile ? () => { setSelected(null); } : undefined}
                        >
                            <div
                                style={{
                                    ...card, padding: 0, background: selected.color === '#ffffff' ? '#fafbfc' : selected.color,
                                    maxWidth: "100%",
                                    ...(isMobile ? {
                                        flex: 1, borderRadius: 0, display: "flex",
                                        flexDirection: "column" as const, overflow: "hidden",
                                        minHeight: 0,
                                    } : isExpanded ? {
                                        flex: 1, display: "flex", flexDirection: "column" as const,
                                        overflow: "hidden", borderRadius: 0,
                                        border: "none", boxShadow: "none",
                                        minHeight: 0,
                                    } : { display: "flex", flexDirection: "column" as const, maxHeight: "calc(100vh - 80px)", height: "80vh", overflow: "hidden", position: "sticky" as const, top: 0 }),
                                }}
                                onClick={isMobile ? (e: React.MouseEvent) => e.stopPropagation() : undefined}
                            >
                                {/* Header */}
                                <div style={{ padding: isMobile ? "14px 16px" : "20px 28px", background: "rgba(255, 255, 255, 0.96)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(229, 231, 238, 0.6)", flexShrink: 0 }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: isMobile ? 10 : 14 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                            <Edit3 size={isMobile ? 16 : 18} color="#ec4899" />
                                            <span style={{ fontSize: isMobile ? 12 : 13, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                                                Spreadsheet Editor
                                            </span>
                                            {/* Auto-save indicator */}
                                            <AnimatePresence mode="wait">
                                                {autoSaveStatus === 'saving' && (
                                                    <motion.span key="saving" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ fontSize: 11, color: "#f59e0b", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                                                        <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} /> Saving...
                                                    </motion.span>
                                                )}
                                                {autoSaveStatus === 'saved' && (
                                                    <motion.span key="saved" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} style={{ fontSize: 11, color: "#10b981", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                                                        <Check size={11} /> Saved
                                                    </motion.span>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                            <button onClick={exportToCSV} title="Export CSV" style={{ padding: isMobile ? "6px 10px" : "8px 12px", borderRadius: 10, border: "1.5px solid #e5e7ee", background: "#ffffff", cursor: "pointer", color: "#5a6170", display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, transition: "all 0.2s" }}>
                                                <Download size={14} /> {!isMobile && "Export"}
                                            </button>
                                            {!isMobile && (
                                                <button
                                                    onClick={() => setIsExpanded(!isExpanded)}
                                                    title={isExpanded ? "Collapse" : "Expand Fullscreen"}
                                                    style={{
                                                        padding: "8px 12px", borderRadius: 10,
                                                        border: isExpanded ? "1.5px solid #2563eb" : "1.5px solid #e5e7ee",
                                                        background: isExpanded ? "linear-gradient(135deg, #3b82f6, #2563eb)" : "#ffffff",
                                                        cursor: "pointer",
                                                        color: isExpanded ? "#fff" : "#5a6170",
                                                        display: "flex", alignItems: "center", justifyContent: "center",
                                                        transition: "all 0.2s",
                                                        boxShadow: isExpanded ? "0 2px 8px rgba(37,99,235,0.3)" : "none",
                                                    }}
                                                >
                                                    {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                                                </button>
                                            )}
                                            <button onClick={() => { setSelected(null); setIsExpanded(false); }} style={{ padding: isMobile ? "6px 10px" : "8px 12px", borderRadius: 10, border: "1.5px solid #e5e7ee", background: "#ffffff", cursor: "pointer", color: "#5a6170", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}>
                                                <X size={16} />
                                            </button>
                                        </div>
                                    </div>

                                    <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row", gap: isMobile ? 10 : 14, alignItems: isMobile ? "stretch" : "flex-end", justifyContent: "space-between" }}>
                                        <div style={{ flex: 1 }}>
                                            <input
                                                style={{ ...inputStyle, fontSize: isMobile ? 18 : 22, fontWeight: 900, padding: isMobile ? "10px 14px" : "10px 16px", background: "rgba(255,255,255,0.9)", border: "1.5px solid transparent", borderRadius: 10 }}
                                                value={selected.title}
                                                onChange={(e) => handleTitleChange(e.target.value)}
                                                placeholder="Sheet title..."
                                            />
                                        </div>
                                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                                            {/* Color swatches inline */}
                                            {COLORS.map((c) => (
                                                <button key={c.value} onClick={() => handleColorChange(c.value)} title={c.label} style={{
                                                    width: 26, height: 26, borderRadius: 7, border: selected.color === c.value ? "2.5px solid #ec4899" : "1.5px solid rgba(229,231,238,0.8)",
                                                    background: c.value === "#ffffff" ? "linear-gradient(135deg, #ffffff, #f9fafb)" : c.value, cursor: "pointer", transition: "all 0.15s ease",
                                                    boxShadow: selected.color === c.value ? "0 0 0 3px rgba(236,72,153,0.12)" : "none",
                                                    transform: selected.color === c.value ? "scale(1.15)" : "scale(1)", flexShrink: 0,
                                                }} />
                                            ))}
                                            <div style={{ width: 1, height: 20, background: "#e5e7ee", margin: "0 4px" }} />
                                            <button onClick={addColumn} title="Add Column" style={{ padding: "7px 12px", borderRadius: 8, border: "1.5px solid #e5e7ee", background: "#fff", cursor: "pointer", fontWeight: 600, fontSize: 12, color: "#475569", display: "flex", alignItems: "center", gap: 4, transition: "all 0.15s" }}>
                                                <Plus size={12} /><ColumnsIcon size={13} />
                                            </button>
                                            <button onClick={addRow} title="Add Row" style={{ padding: "7px 12px", borderRadius: 8, border: "none", background: "linear-gradient(135deg, #ec4899, #d946ef)", color: "#fff", cursor: "pointer", fontWeight: 700, fontSize: 12, display: "flex", alignItems: "center", gap: 4, boxShadow: "0 2px 8px rgba(236,72,153,0.25)" }}>
                                                <Plus size={12} /><RowsIcon size={13} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Hint bar */}
                                    <div style={{ marginTop: 10, fontSize: 11, color: '#9ca3af', fontStyle: 'italic' }}>
                                        💡 Right-click on rows or column headers for more options (insert, delete, rename)
                                    </div>
                                </div>

                                {/* Content Grid Area */}
                                <div
                                    style={{
                                        padding: isMobile ? "8px" : "20px 28px",
                                        flex: 1,
                                        overflow: "hidden",
                                        display: "flex",
                                        flexDirection: "column",
                                        width: "100%",
                                        minHeight: 0, // Flexbox shrink fix
                                    }}
                                    onContextMenu={handleGridContextMenu}
                                >
                                    <div
                                        className="sheet-grid-container"
                                        style={{
                                            flex: 1,
                                            minHeight: 200,
                                            width: "100%",
                                            overflow: "auto",
                                        }}
                                    >
                                        <DataGrid
                                            columns={displayColumns}
                                            rows={gridRows}
                                            onRowsChange={handleRowsChange}
                                            className="rdg-light"
                                            rowHeight={isMobile ? 38 : 35}
                                            headerRowHeight={isMobile ? 42 : 40}
                                            style={{ height: '100%', minWidth: isMobile ? rawColumns.length * 120 : undefined, border: "none" }}
                                        />
                                    </div>
                                </div>

                                {/* Footer */}
                                <div style={{ padding: isMobile ? "12px 16px" : "14px 28px", background: "rgba(255, 255, 255, 0.96)", backdropFilter: "blur(12px)", borderTop: "1px solid rgba(229, 231, 238, 0.6)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, flexShrink: 0 }}>
                                    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                                        <div style={{ fontSize: 12, color: "#9ca3af", display: "flex", alignItems: "center", gap: 6 }}>
                                            <Clock size={12} />
                                            {format(selected.updatedAt, "MMM d, yyyy 'at' h:mm a")}
                                        </div>
                                    </div>
                                    <div style={{ display: "flex", gap: 12, alignItems: "center", fontSize: 12, color: "#9ca3af" }}>
                                        <span style={{ fontWeight: 600 }}>{gridRows.length} rows</span>
                                        <span>•</span>
                                        <span style={{ fontWeight: 600 }}>{rawColumns.filter(c => c.key !== 'id').length} columns</span>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </div>
            )}

            {/* Context Menu Overlay */}
            {contextMenu && (
                <ContextMenu
                    menu={contextMenu}
                    onClose={() => setContextMenu(null)}
                    onAction={handleContextAction}
                />
            )}
        </div>
    );
}
