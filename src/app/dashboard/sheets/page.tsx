"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Plus, X, Loader2, Clock, Edit3, Check, RowsIcon, ColumnsIcon, Download, Maximize2, Minimize2, TableProperties, FilterX, Archive, Star, Pin, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useLayout } from "@/context/LayoutContext";
import { Sheet, NoteStatus } from "@/types";
import { AnimatePresence, motion } from "framer-motion";
import { format } from "date-fns";
import { useIsMobile, useIsTablet } from "@/hooks/useMediaQuery";
import { NOTE_COLORS } from "@/lib/constants";

import GuestBanner from "@/components/ui/GuestBanner";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";

import SheetCard from "@/components/sheets/SheetCard";
import SheetCreateForm from "@/components/sheets/SheetCreateForm";
import ContextMenu, { type ContextMenuState } from "@/components/sheets/ContextMenu";
import SheetToolbar, { SheetViewMode, SheetSortOption, SheetFilterStatus } from "@/components/sheets/SheetToolbar";

import { DataGrid, RenderEditCellProps } from 'react-data-grid';
import 'react-data-grid/lib/styles.css';

// ───── Custom Text Editor for react-data-grid cell editing ─────
function TextEditor({ row, column, onRowChange, onClose }: RenderEditCellProps<any>) {
    const escapePressedRef = useRef(false);
    return (
        <input
            autoFocus
            style={{
                width: '100%', height: '100%', border: 'none',
                outline: 'none', padding: '0 12px',
                background: 'rgba(16,185,129,0.04)',
                boxShadow: 'inset 0 0 0 2px #10B981',
                fontFamily: 'inherit', fontSize: 13, color: '#111827',
            }}
            value={row[column.key as keyof typeof row] as string || ''}
            onChange={(e) => onRowChange({ ...row, [column.key]: e.target.value })}
            onBlur={() => {
                // Don't commit if user pressed Escape
                if (!escapePressedRef.current) onClose(true, false);
                escapePressedRef.current = false;
            }}
            onKeyDown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); onClose(true, false); }
                if (e.key === 'Escape') { escapePressedRef.current = true; onClose(false, false); }
            }}
        />
    );
}

const card = { background: "#ffffff", borderRadius: 16, border: "1.5px solid #e5e7eb", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", overflow: "hidden" };

// ───── Main Component ─────
export default function SheetsPage() {
    const { user } = useAuth();
    const isMobile = useIsMobile();
    const isTablet = useIsTablet();
    const { setSidebarCollapsed, enterFullscreen, exitFullscreen } = useLayout();

    const { sheets, loading, createSheet, updateSheet, updateSheetOptimistic, deleteSheet } = useData();
    
    // UI State
    const [search, setSearch] = useState("");
    const [viewMode, setViewMode] = useState<SheetViewMode>("grid");
    const [sort, setSort] = useState<SheetSortOption>("newest");
    const [filter, setFilter] = useState<SheetFilterStatus>("all");
    
    // Editor State
    const [selected, setSelected] = useState<Sheet | null>(null);
    const [saving, setSaving] = useState(false);
    const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
    const [isExpanded, setIsExpanded] = useState(false);
    const [showCardList, setShowCardList] = useState(true);

    // Context menu state (Google Sheets-style right-click)
    const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

    // Inline column rename state
    const [editingColumnKey, setEditingColumnKey] = useState<string | null>(null);
    const [editingColumnName, setEditingColumnName] = useState("");

    // Create new sheet state
    const [showNew, setShowNew] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newColor, setNewColor] = useState("#ffffff");
    const [newStatus, setNewStatus] = useState<NoteStatus>("active");

    // Grid State — stored as raw data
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
            status: newStatus,
            columns: initialColumns,
            data: initialRows
        });
        setNewTitle("");
        setNewColor("#ffffff");
        setNewStatus("active");
        setShowNew(false);
        setSaving(false);
    };

    const handleDelete = async (id: string) => {
        await deleteSheet(id);
        if (selected?.id === id) {
            setSelected(null);
        }
    };

    const handleTogglePin = (id: string) => {
      const sheet = sheets.find(s => s.id === id);
      if (sheet) updateSheet(id, { isPinned: !sheet.isPinned });
    };

    const handleToggleFavorite = (id: string) => {
      const sheet = sheets.find(s => s.id === id);
      if (sheet) updateSheet(id, { isFavorite: !sheet.isFavorite });
    };

    const handleStatusChangeAction = (id: string, status: NoteStatus) => {
      updateSheet(id, { status });
    };

    // ───── Setup display columns with inline renderers ─────
    const getDisplayColumns = useCallback(() => {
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
                                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                if (e.key === 'Escape') {
                                    setEditingColumnKey(null);
                                    setEditingColumnName("");
                                }
                            }}
                            style={{
                                width: '100%', border: 'none', outline: 'none',
                                background: 'rgba(16,185,129,0.08)', borderRadius: 4,
                                padding: '2px 6px', fontSize: 13, fontWeight: 700,
                                color: '#111827', fontFamily: 'inherit',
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
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 700, color: '#111827', fontSize: 13 }}>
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
            case 'insertRowAbove': insertRowAt(payload as number); break;
            case 'insertRowBelow': insertRowAt((payload as number) + 1); break;
            case 'deleteRow': deleteRow(payload as number); break;
            case 'renameColumn':
                const col = rawColumns.find(c => c.key === payload);
                if (col) {
                    setEditingColumnKey(col.key);
                    setEditingColumnName(col.name);
                }
                break;
            case 'insertColumnLeft': insertColumnAt(payload as string, 'left'); break;
            case 'insertColumnRight': insertColumnAt(payload as string, 'right'); break;
            case 'deleteColumn': deleteColumn(payload as string); break;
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

    // ── Data Filtering & Sorting ────────────────────────
    const filteredAndSortedSheets = useMemo(() => {
        let result = [...sheets];

        // 1. Text Search
        if (search) {
            const query = search.toLowerCase();
            result = result.filter((s) => s.title.toLowerCase().includes(query));
        }

        // 2. Status / Category Filter
        switch (filter) {
            case "active":
                result = result.filter((s) => s.status === "active");
                break;
            case "draft":
                result = result.filter((s) => s.status === "draft");
                break;
            case "archived":
                result = result.filter((s) => s.status === "archived");
                break;
            case "pinned":
                result = result.filter((s) => s.isPinned);
                break;
            case "favorites":
                result = result.filter((s) => s.isFavorite);
                break;
            case "all":
            default:
                break;
        }

        // 3. Sorting
        result.sort((a, b) => {
            // Pinned items always float to the top
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;

            switch (sort) {
                case "oldest": return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                case "recently-updated": return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
                case "title": return a.title.localeCompare(b.title);
                case "newest":
                default: return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            }
        });

        return result;
    }, [sheets, search, filter, sort]);

    // Collapse sidebar when a sheet is selected (desktop), restore on deselect
    useEffect(() => {
        if (!isMobile) {
            setSidebarCollapsed(!!selected);
        }
    }, [selected, isMobile, setSidebarCollapsed]);

    // Sync fullscreen state with LayoutContext
    useEffect(() => {
        if (isExpanded) enterFullscreen();
        else exitFullscreen();
    }, [isExpanded, enterFullscreen, exitFullscreen]);

    // Clean up fullscreen on unmount
    useEffect(() => {
        return () => { exitFullscreen(); setSidebarCollapsed(false); };
    }, [exitFullscreen, setSidebarCollapsed]);

    // Prevent body scroll when mobile editor or expanded mode is open
    useEffect(() => {
        if ((isMobile && selected) || isExpanded) {
            document.body.style.overflow = "hidden";
            return () => { document.body.style.overflow = ""; };
        }
    }, [isMobile, selected, isExpanded]);

    // Close context menu on Escape, exit fullscreen on Escape
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (contextMenu) { setContextMenu(null); return; }
                if (isExpanded) { setIsExpanded(false); return; }
            }
        };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, [contextMenu, isExpanded]);

    // Get display columns on every render
    const displayColumns = getDisplayColumns();

    // ── Empty state message varies by filter ─────────────
    const emptyMessage = useMemo(() => {
        if (search) return { title: "No matches", subtitle: "Try a different search term" };
        switch (filter) {
            case "active": return { title: "No active sheets", subtitle: "Create a new sheet to get started" };
            case "draft": return { title: "No drafts", subtitle: "Drafts will appear here" };
            case "archived": return { title: "No archived sheets", subtitle: "Archived sheets will appear here" };
            case "pinned": return { title: "No pinned sheets", subtitle: "Pin important sheets to keep them at the top" };
            case "favorites": return { title: "No favorites", subtitle: "Star sheets to add them to favorites" };
            default: return { title: "No sheets found", subtitle: "Start organizing your data!" };
        }
    }, [search, filter]);

    // Handle right-click on the DataGrid area
    const handleGridContextMenu = (e: React.MouseEvent) => {
        const cell = (e.target as HTMLElement).closest('.rdg-cell') as HTMLElement;
        if (!cell) return;

        const row = cell.closest('.rdg-row') as HTMLElement;
        const isHeaderRow = cell.closest('.rdg-header-row');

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
            const rowIdx = ariaRowIdx ? parseInt(ariaRowIdx, 10) - 2 : -1;
            if (rowIdx >= 0 && rowIdx < gridRows.length) {
                e.preventDefault();
                setContextMenu({ x: e.clientX, y: e.clientY, type: 'cell', rowIdx, colKey, colName });
            }
        }
    };

    const totalSheets = sheets.length;
    const activeCount = sheets.filter((s) => s.status === "active").length;
    const pinnedCount = sheets.filter((s) => s.isPinned).length;
    const favoriteCount = sheets.filter((s) => s.isFavorite).length;
    const archivedCount = sheets.filter((s) => s.status === "archived").length;
    
    const latestSheet = sheets.length > 0 ? [...sheets].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0] : null;

    const stats = [
      { label: "Active", value: activeCount, icon: TableProperties, color: "#10B981", bg: "rgba(16,185,129,0.08)" },
      { label: "Pinned", value: pinnedCount, icon: Pin, color: "#10B981", bg: "rgba(16,185,129,0.12)" },
      { label: "Favorites", value: favoriteCount, icon: Star, color: "#F59E0B", bg: "rgba(245,158,11,0.08)" },
      { label: "Archived", value: archivedCount, icon: Archive, color: "#94A3B8", bg: "rgba(148,163,184,0.08)" },
    ];

    // ───── Fullscreen Editor (100vw × 100vh) ─────
    if (isExpanded && selected && !isMobile) {
        return (
            <div className="flex flex-col w-full h-screen overflow-hidden animate-[fadeIn_0.2s_ease]">
                <div
                    className="flex flex-col flex-1 min-h-0 w-full"
                    style={{ background: selected.color === '#ffffff' ? '#ffffff' : selected.color }}
                >
                    {/* Fullscreen Editor Header */}
                    <div className="flex-shrink-0 px-6 py-4 bg-white/97 backdrop-blur-xl border-b border-gray-200/70">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                                <Edit3 size={16} color="#10B981" />
                                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Spreadsheet Editor</span>
                                <AnimatePresence mode="wait">
                                    {autoSaveStatus === 'saving' && (
                                        <motion.span key="saving" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[11px] text-amber-500 font-semibold flex items-center gap-1">
                                            <Loader2 size={11} className="animate-spin" /> Saving...
                                        </motion.span>
                                    )}
                                    {autoSaveStatus === 'saved' && (
                                        <motion.span key="saved" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1">
                                            <Check size={11} /> Saved
                                        </motion.span>
                                    )}
                                </AnimatePresence>
                            </div>
                            <div className="flex items-center gap-2">
                                <button onClick={exportToCSV} title="Export CSV" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 text-[11px] font-semibold hover:bg-gray-50 transition-all cursor-pointer">
                                    <Download size={13} /> Export
                                </button>
                                <button
                                    onClick={() => setIsExpanded(false)}
                                    title="Exit Fullscreen (ESC)"
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-[1.5px] border-emerald-500 text-white text-[11px] font-bold cursor-pointer transition-all"
                                    style={{ background: "linear-gradient(135deg, #34D399, #059669)", boxShadow: "0 2px 8px rgba(16,185,129,0.3)" }}
                                >
                                    <Minimize2 size={13} /> Exit Fullscreen
                                </button>
                                <button onClick={() => { setSelected(null); setIsExpanded(false); }} className="flex items-center justify-center size-8 rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 transition-all cursor-pointer">
                                    <X size={15} />
                                </button>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 flex-wrap">
                            <input
                                className="flex-1 min-w-0 text-xl font-extrabold text-gray-900 bg-gray-50/80 border border-gray-200 rounded-lg px-3.5 py-2 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
                                value={selected.title}
                                onChange={(e) => handleTitleChange(e.target.value)}
                                placeholder="Sheet title..."
                            />
                            <div className="flex items-center gap-1.5">
                                {NOTE_COLORS.map((c) => (
                                    <button key={c.value} onClick={() => handleColorChange(c.value)} title={c.label} className="transition-all cursor-pointer" style={{
                                        width: 22, height: 22, borderRadius: 5, border: selected.color === c.value ? "2.5px solid #10B981" : "1.5px solid rgba(229,231,238,0.8)",
                                        background: c.value === "#ffffff" ? "linear-gradient(135deg, #fff, #f9fafb)" : c.value,
                                        boxShadow: selected.color === c.value ? "0 0 0 3px rgba(16,185,129,0.12)" : "none",
                                        transform: selected.color === c.value ? "scale(1.1)" : "scale(1)", flexShrink: 0,
                                    }} />
                                ))}
                            </div>
                            <div className="flex items-center gap-2">
                                <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 text-[11px] font-semibold hover:bg-gray-50 transition-all cursor-pointer" onClick={addColumn} title="Add Column">
                                    <Plus size={11} /><ColumnsIcon size={12} />
                                </button>
                                <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border-none text-white text-[11px] font-bold cursor-pointer transition-all hover:opacity-90" onClick={addRow} title="Add Row" style={{ background: "linear-gradient(135deg, #10B981, #059669)", boxShadow: "0 2px 8px rgba(16,185,129,0.25)" }}>
                                    <Plus size={11} /><RowsIcon size={12} />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Fullscreen Grid — fills all remaining space */}
                    <div className="flex-1 min-h-0 overflow-hidden flex flex-col px-4 py-3" onContextMenu={handleGridContextMenu}>
                        <div className="sheet-grid-container flex-1 min-h-0" style={{ overflow: "auto", WebkitOverflowScrolling: "touch" }}>
                            <DataGrid
                                columns={displayColumns}
                                rows={gridRows}
                                onRowsChange={handleRowsChange}
                                className="rdg-light"
                                rowHeight={36}
                                headerRowHeight={42}
                                style={{ blockSize: '100%', border: "none" }}
                            />
                        </div>
                    </div>

                    {/* Fullscreen Footer */}
                    <div className="flex-shrink-0 px-6 py-2.5 bg-white/97 backdrop-blur-xl border-t border-gray-200/70 flex items-center justify-between">
                        <div className="flex items-center gap-4 text-xs text-gray-400">
                            <span className="flex items-center gap-1.5"><Clock size={11} /> {format(selected.updatedAt, "MMM d, yyyy 'at' h:mm a")}</span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-gray-400">
                            <span className="font-semibold">{gridRows.length} rows</span>
                            <span>•</span>
                            <span className="font-semibold">{rawColumns.filter(c => c.key !== 'id').length} columns</span>
                            <span className="text-gray-300">|</span>
                            <span className="text-[10px] text-gray-300">Press ESC to exit</span>
                        </div>
                    </div>
                </div>

                {/* Context Menu */}
                {contextMenu && (
                    <ContextMenu menu={contextMenu} onClose={() => setContextMenu(null)} onAction={handleContextAction} />
                )}
            </div>
        );
    }

    // ───── Normal Layout ─────
    return (
        <div className="w-full overflow-x-hidden animate-[fadeInUp_0.4s_ease_both]">
            {/* Dashboard Top Cards — hidden when editing to maximize workspace */}
            {!selected && (
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4 md:gap-5 mb-6 mt-1">
                    {/* ── Dark Activity Card ────────────────────── */}
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4 }}
                        className="md:col-span-2 bg-[#0b1021] rounded-2xl p-6 shadow-md flex flex-col justify-between relative overflow-hidden min-h-[150px]"
                    >
                        <div className="relative z-10">
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-7 h-7 rounded-full bg-secondary-500/20 flex items-center justify-center">
                                    <svg className="w-4 h-4 text-secondary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                </div>
                                <span className="text-[11px] font-bold text-gray-400 tracking-wider uppercase">Sheets Overview</span>
                            </div>
                            <h3 className="text-white text-3xl font-bold mt-1 tracking-tight">
                                {totalSheets}
                                <span className="text-sm font-semibold text-gray-400 ml-2">{totalSheets === 1 ? "Sheet" : "Sheets"}</span>
                            </h3>
                            {latestSheet ? (
                                <p className="text-gray-400 text-sm font-medium mt-1.5">
                                    Last updated: {format(latestSheet.updatedAt, "MMM d, yyyy")}
                                </p>
                            ) : (
                                <p className="text-gray-400 text-sm font-medium mt-1.5">Create your first sheet</p>
                            )}
                        </div>
                        <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-secondary-500/10 rounded-full blur-2xl" />
                        <div className="absolute right-12 top-4 w-20 h-20 bg-secondary-600/5 rounded-full blur-xl" />
                    </motion.div>

                    {/* ── Mini Stat Cards ───────────────────────── */}
                    <div className="md:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                        {stats.map((s, i) => (
                            <motion.div
                                key={s.label}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, delay: 0.05 * (i + 1) }}
                                className="bg-white rounded-2xl p-4 md:p-5 shadow-sm border border-gray-100 flex flex-col justify-between min-h-[120px]"
                            >
                                <div
                                    className="flex items-center justify-center size-9 rounded-xl"
                                    style={{ backgroundColor: s.bg }}
                                >
                                    <s.icon size={17} style={{ color: s.color }} />
                                </div>
                                <div className="mt-3">
                                    <div className="text-2xl font-bold text-gray-900 tracking-tight leading-none">{s.value}</div>
                                    <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mt-1">{s.label}</div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            )}

            {/* ── New Sheet Button ─────────────────────────── */}
            {!selected && (
                <div className="flex justify-end mb-4">
                    <Button
                        variant="primary"
                        icon={<Plus size={16} />}
                        onClick={() => setShowNew(!showNew)}
                        className="px-5 py-2.5 bg-gradient-to-r from-secondary-500 to-secondary-600 hover:from-secondary-600 hover:to-secondary-700 text-white shadow-sm font-semibold rounded-xl"
                    >
                        New Sheet
                    </Button>
                </div>
            )}

            {/* Guest Banner */}
            {!user && sheets.length > 0 && !selected && <GuestBanner accentColor="#10B981" className="mb-5 md:mb-7" />}

            {/* Create Form */}
            {!selected && (
                <SheetCreateForm
                    visible={showNew}
                    saving={saving}
                    title={newTitle}
                    color={newColor}
                    status={newStatus}
                    onTitleChange={setNewTitle}
                    onColorChange={setNewColor}
                    onStatusChange={setNewStatus}
                    onCreate={handleCreate}
                    onCancel={() => { setShowNew(false); setNewTitle(""); }}
                />
            )}

            {/* ── Toolbar ─────────────────────────────────── */}
            {!selected && (
                <SheetToolbar
                    search={search}
                    onSearchChange={setSearch}
                    viewMode={viewMode}
                    onViewModeChange={setViewMode}
                    sort={sort}
                    onSortChange={setSort}
                    filter={filter}
                    onFilterChange={setFilter}
                />
            )}

            {/* Content Area */}
            {loading ? (
                <div className="flex justify-center items-center py-20">
                    <Loader2 size={40} className="animate-spin text-secondary-500" />
                </div>
            ) : selected ? (
                /* ─── Editor Active: 2-column layout that fills available height ─── */
                <div className="flex gap-4 w-full" style={{ height: 'calc(100vh - 120px)' }}>
                    {/* Collapsible Card List Panel */}
                    {!isMobile && !isTablet && showCardList && (
                        <motion.div
                            initial={{ width: 0, opacity: 0 }}
                            animate={{ width: 300, opacity: 1 }}
                            exit={{ width: 0, opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            className="shrink-0 flex flex-col h-full overflow-hidden"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Sheets</span>
                                <button
                                    onClick={() => setShowCardList(false)}
                                    className="flex items-center justify-center size-6 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all cursor-pointer border-none bg-transparent"
                                    title="Hide panel"
                                >
                                    <PanelLeftClose size={14} />
                                </button>
                            </div>
                            <div className="sheet-scroll-area flex-1 overflow-y-auto pr-1 pb-2">
                                <div className="grid grid-cols-1 gap-2">
                                    {filteredAndSortedSheets.map((sheet) => (
                                        <SheetCard
                                            key={sheet.id}
                                            sheet={sheet}
                                            isSelected={selected?.id === sheet.id}
                                            viewMode="list"
                                            onSelect={setSelected}
                                            onDelete={handleDelete}
                                            onStatusChange={handleStatusChangeAction}
                                            onTogglePin={handleTogglePin}
                                            onToggleFavorite={handleToggleFavorite}
                                        />
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* Editor Column — takes all remaining space */}
                    <motion.div
                        initial={{ opacity: 0, x: isMobile ? 0 : 12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex-1 min-w-0 flex flex-col h-full"
                        style={isMobile ? {
                            position: "fixed", inset: 0, zIndex: 100,
                            background: "rgba(0,0,0,0.5)", display: "flex",
                            flexDirection: "column", backdropFilter: "blur(4px)",
                        } : undefined}
                        onClick={isMobile ? () => { setSelected(null); } : undefined}
                    >
                        <div
                            className="flex flex-col flex-1 min-h-0 overflow-hidden"
                            style={{
                                ...card, padding: 0,
                                background: selected.color === '#ffffff' ? '#ffffff' : selected.color,
                                ...(isMobile ? { flex: 1, borderRadius: 0, height: "100%", width: "100%" } : {}),
                            }}
                            onClick={isMobile ? (e: React.MouseEvent) => e.stopPropagation() : undefined}
                        >
                            {/* Editor Header */}
                            <div className="flex-shrink-0" style={{ padding: isMobile ? "14px 16px" : "16px 20px", background: "rgba(255, 255, 255, 0.97)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(229, 231, 238, 0.7)" }}>
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2.5">
                                        {/* Show panel button when card list is hidden */}
                                        {!isMobile && !isTablet && !showCardList && (
                                            <button
                                                onClick={() => setShowCardList(true)}
                                                className="flex items-center justify-center size-7 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all cursor-pointer border border-gray-200 bg-white"
                                                title="Show sheets panel"
                                            >
                                                <PanelLeftOpen size={14} />
                                            </button>
                                        )}
                                        <Edit3 size={isMobile ? 15 : 16} color="#10B981" />
                                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                                            Spreadsheet Editor
                                        </span>
                                        <AnimatePresence mode="wait">
                                            {autoSaveStatus === 'saving' && (
                                                <motion.span key="saving" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[11px] text-amber-500 font-semibold flex items-center gap-1">
                                                    <Loader2 size={11} className="animate-spin" /> Saving...
                                                </motion.span>
                                            )}
                                            {autoSaveStatus === 'saved' && (
                                                <motion.span key="saved" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1">
                                                    <Check size={11} /> Saved
                                                </motion.span>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <button onClick={exportToCSV} title="Export CSV" className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 text-[11px] font-semibold hover:bg-gray-50 transition-all cursor-pointer">
                                            <Download size={13} /> {!isMobile && "Export"}
                                        </button>
                                        {!isMobile && (
                                            <button
                                                onClick={() => setIsExpanded(true)}
                                                title="Expand Fullscreen"
                                                className="flex items-center justify-center size-8 rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 transition-all cursor-pointer"
                                            >
                                                <Maximize2 size={13} />
                                            </button>
                                        )}
                                        <button onClick={() => { setSelected(null); setIsExpanded(false); }} className="flex items-center justify-center size-8 rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 transition-all cursor-pointer">
                                            <X size={15} />
                                        </button>
                                    </div>
                                </div>

                                {/* Title + color + actions in one compact row */}
                                <div className="flex items-center gap-3 flex-wrap">
                                    <input
                                        className="flex-1 min-w-0 text-lg font-extrabold text-gray-900 bg-gray-50/80 border border-gray-200 rounded-lg px-3 py-2 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
                                        value={selected.title}
                                        onChange={(e) => handleTitleChange(e.target.value)}
                                        placeholder="Sheet title..."
                                        style={{ fontSize: isMobile ? 16 : 18 }}
                                    />
                                    <div className="flex items-center gap-1.5">
                                        {NOTE_COLORS.map((c) => (
                                            <button key={c.value} onClick={() => handleColorChange(c.value)} title={c.label} className="transition-all cursor-pointer" style={{
                                                width: 22, height: 22, borderRadius: 5,
                                                border: selected.color === c.value ? "2.5px solid #10B981" : "1.5px solid rgba(229,231,238,0.8)",
                                                background: c.value === "#ffffff" ? "linear-gradient(135deg, #fff, #f9fafb)" : c.value,
                                                boxShadow: selected.color === c.value ? "0 0 0 3px rgba(16,185,129,0.12)" : "none",
                                                transform: selected.color === c.value ? "scale(1.1)" : "scale(1)", flexShrink: 0,
                                            }} />
                                        ))}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 text-[11px] font-semibold hover:bg-gray-50 transition-all cursor-pointer" onClick={addColumn} title="Add Column">
                                            <Plus size={11} /><ColumnsIcon size={12} />
                                        </button>
                                        <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border-none text-white text-[11px] font-bold cursor-pointer transition-all hover:opacity-90" onClick={addRow} title="Add Row" style={{ background: "linear-gradient(135deg, #10B981, #059669)", boxShadow: "0 2px 8px rgba(16,185,129,0.25)" }}>
                                            <Plus size={11} /><RowsIcon size={12} />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Grid fills all remaining vertical space */}
                            <div className="flex-1 min-h-0 overflow-hidden flex flex-col" style={{ padding: isMobile ? "6px" : "8px 16px 12px" }} onContextMenu={handleGridContextMenu}>
                                <div className="sheet-grid-container flex-1 min-h-0" style={{ overflow: "auto", WebkitOverflowScrolling: "touch" }}>
                                    <DataGrid
                                        columns={displayColumns}
                                        rows={gridRows}
                                        onRowsChange={handleRowsChange}
                                        className="rdg-light"
                                        rowHeight={isMobile ? 38 : 35}
                                        headerRowHeight={isMobile ? 42 : 40}
                                        style={{
                                            blockSize: '100%',
                                            minWidth: isMobile ? Math.max(rawColumns.length * 110, 320) : undefined,
                                            border: "none",
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Editor Footer */}
                            <div className="flex-shrink-0 px-4 py-2.5 bg-white/97 backdrop-blur-xl border-t border-gray-200/70 flex items-center justify-between flex-wrap gap-2">
                                <div className="flex items-center gap-3 text-xs text-gray-400">
                                    <span className="flex items-center gap-1.5"><Clock size={11} /> {format(selected.updatedAt, "MMM d, yyyy 'at' h:mm a")}</span>
                                </div>
                                <div className="flex items-center gap-3 text-xs text-gray-400">
                                    <span className="font-semibold">{gridRows.length} rows</span>
                                    <span>•</span>
                                    <span className="font-semibold">{rawColumns.filter(c => c.key !== 'id').length} columns</span>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            ) : (
                /* ─── No sheet selected: sheet cards grid ─── */
                <div>
                    {sheets.length === 0 ? (
                        <EmptyState
                            icon={<TableProperties size={28} className="text-secondary-400" />}
                            title={emptyMessage.title}
                            subtitle={emptyMessage.subtitle}
                        />
                    ) : filteredAndSortedSheets.length === 0 ? (
                        <EmptyState
                            icon={<FilterX size={28} className="text-secondary-400" />}
                            title={emptyMessage.title}
                            subtitle={emptyMessage.subtitle}
                        />
                    ) : (
                        <div
                            className={`grid ${viewMode === "grid" ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 md:gap-5" : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3 md:gap-4"} items-start`}
                        >
                            {filteredAndSortedSheets.map((sheet) => (
                                <SheetCard
                                    key={sheet.id}
                                    sheet={sheet}
                                    isSelected={false}
                                    viewMode={viewMode}
                                    onSelect={setSelected}
                                    onDelete={handleDelete}
                                    onStatusChange={handleStatusChangeAction}
                                    onTogglePin={handleTogglePin}
                                    onToggleFavorite={handleToggleFavorite}
                                />
                            ))}
                        </div>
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

            {/* Pro Tip Footprint — only in list view */}
            {!loading && sheets.length > 0 && !selected && (
                <div className="mt-8 flex items-center justify-center w-full pb-8">
                    <div className="inline-flex items-center gap-2 bg-[#f8fafc] px-4 py-2 rounded-full border border-gray-200/70 shadow-sm transition-all hover:bg-white hover:shadow-md cursor-default">
                        <span className="text-xl leading-none" role="img" aria-label="lightbulb">💡</span>
                        <span className="text-xs font-bold text-gray-500 tracking-wider uppercase ml-1">Pro Tip:</span>
                        <span className="text-[13px] text-gray-600 font-medium tracking-tight flex items-center">
                            Press
                            <span className="px-1.5 py-0.5 mx-1.5 rounded-md bg-white border border-gray-200 text-gray-800 font-mono text-[10px] shadow-sm font-bold min-w-[24px] text-center">CMD</span>
                            +
                            <span className="px-1.5 py-0.5 mx-1.5 rounded-md bg-white border border-gray-200 text-gray-800 font-mono text-[10px] shadow-sm font-bold min-w-[20px] text-center">K</span>
                            to search sheets everywhere
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
