"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Plus, X, Loader2, Clock, Edit3, Grid as GridIcon, Check, RowsIcon, ColumnsIcon, Download, Maximize2, Minimize2, TableProperties, FilterX } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Sheet, NoteStatus } from "@/types";
import { AnimatePresence, motion } from "framer-motion";
import { format } from "date-fns";
import { useIsMobile, useIsTablet } from "@/hooks/useMediaQuery";
import { NOTE_COLORS } from "@/lib/constants";

import PageHeader from "@/components/ui/PageHeader";
import GuestBanner from "@/components/ui/GuestBanner";
import Loader from "@/components/ui/Loader";
import Button from "@/components/ui/Button";

import SheetCard from "@/components/sheets/SheetCard";
import SheetCreateForm from "@/components/sheets/SheetCreateForm";
import ContextMenu, { type ContextMenuState } from "@/components/sheets/ContextMenu";
import SheetToolbar, { SheetViewMode, SheetSortOption, SheetFilterStatus } from "@/components/sheets/SheetToolbar";
import SheetStatsBar from "@/components/sheets/SheetStatsBar";

import { DataGrid, RenderEditCellProps } from 'react-data-grid';
import 'react-data-grid/lib/styles.css';

// ───── Custom Text Editor for react-data-grid cell editing ─────
function TextEditor({ row, column, onRowChange, onClose }: RenderEditCellProps<any>) {
    return (
        <input
            autoFocus
            style={{
                width: '100%', height: '100%', border: 'none', outline: 'none',
                padding: '0 12px', background: '#fff', fontFamily: 'inherit',
                fontSize: 14, color: '#111827',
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

const inputStyle = { width: "100%", padding: "14px 16px", borderRadius: 14, border: "2px solid #e5e7eb", fontSize: 15, fontWeight: 600, color: "#111827", outline: "none", transition: "all 0.2s ease", fontFamily: "'Inter', sans-serif" };
const card = { background: "#ffffff", borderRadius: 16, border: "1.5px solid #e5e7eb", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", overflow: "hidden" };

// ───── Main Component ─────
export default function SheetsPage() {
    const { user } = useAuth();
    const isMobile = useIsMobile();
    const isTablet = useIsTablet();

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

    // Get display columns on every render
    const displayColumns = getDisplayColumns();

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

    return (
        <div
            className="mx-auto w-full transition-[max-width] duration-300"
            style={{ maxWidth: isExpanded ? '100%' : (selected && !isMobile && !isTablet ? '100%' : 1400) }}
        >
            {/* Header */}
            <PageHeader
                icon={<TableProperties size={24} color="#fff" />}
                iconGradient="linear-gradient(135deg, #10B981, #059669)"
                title="Sheets"
                subtitle="Data grids • Spreadsheets • Tables"
                action={
                    <Button
                        variant="primary"
                        size="full"
                        icon={<Plus size={17} />}
                        onClick={() => setShowNew(!showNew)}
                        className="md:w-auto md:px-7 bg-gradient-to-r from-secondary-500 to-secondary-600 shadow-[0_4px_12px_rgba(16,185,129,0.25)] hover:shadow-[0_4px_16px_rgba(16,185,129,0.35)]"
                    >
                        New Sheet
                    </Button>
                }
            />

            {/* Guest Banner */}
            {!user && sheets.length > 0 && <GuestBanner accentColor="#10B981" className="mb-5 md:mb-7" />}

            {/* Create Form */}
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

            {/* Content Area */}
            {loading ? (
                <div style={{ display: "flex", justifyContent: "center", alignItems: "center", padding: 100 }}>
                    <Loader2 size={40} className="animate-spin text-secondary-500" />
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: (selected && !isMobile && !isTablet && !isExpanded) ? "380px 1fr" : "1fr", gap: isMobile ? 14 : (selected ? 20 : 28), alignItems: "start" }}>

                    {/* Sheets List Column — hidden when expanded / mobile detail */}
                    <div style={{ display: (isMobile && selected) || (isExpanded && selected) ? "none" : "flex", flexDirection: "column", gap: 14 }}>
                        
                        {!selected && (
                            <SheetStatsBar sheets={sheets} filteredCount={filteredAndSortedSheets.length} />
                        )}

                        {!selected && sheets.length > 0 && (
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

                        {sheets.length === 0 ? (
                            <div className="bg-white border text-center border-gray-100 rounded-3xl py-20 px-6 shadow-sm flex flex-col items-center justify-center">
                                <div className="w-20 h-20 rounded-2xl bg-secondary-50 flex flex-col items-center justify-center mb-5 ring-8 ring-secondary-50/50">
                                    <TableProperties size={32} className="text-secondary-500" />
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-2">Configure Your Data</h3>
                                <p className="text-[15px] font-medium text-gray-400 max-w-[340px] leading-relaxed mb-8">
                                    Start building robust data tables. Track, manage, and review everything seamlessly.
                                </p>
                                <Button
                                    variant="primary"
                                    size="lg"
                                    icon={<Plus size={18} />}
                                    onClick={() => setShowNew(true)}
                                    className="bg-gray-900 hover:bg-gray-800 px-8 text-[15px]"
                                >
                                    Create First Sheet
                                </Button>
                            </div>
                        ) : filteredAndSortedSheets.length === 0 ? (
                            <div className="bg-white border text-center border-gray-100 rounded-3xl py-16 shadow-sm flex flex-col items-center justify-center">
                                <div className="p-4 bg-gray-50 rounded-full mb-4">
                                  <FilterX size={28} className="text-gray-400" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-900 mb-1">No matches found</h3>
                                <p className="text-sm font-medium text-gray-400">Try adjusting your filters or search.</p>
                            </div>
                        ) : (
                            <div 
                                className={`grid ${selected ? 'grid-cols-1 gap-2' : (viewMode === "grid" ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5" : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4")}`}
                            >
                                {filteredAndSortedSheets.map((sheet) => (
                                    <SheetCard
                                        key={sheet.id}
                                        sheet={sheet}
                                        isSelected={selected?.id === sheet.id}
                                        viewMode={selected ? "list" : viewMode}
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

                    {/* Sheet Detail / Editor Column */}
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
                                background: "linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)",
                                display: "flex", flexDirection: "column",
                            } : { minWidth: 0, width: "100%" }}
                            onClick={isMobile ? () => { setSelected(null); } : undefined}
                        >
                            <div
                                style={{
                                    ...card, padding: 0, background: selected.color === '#ffffff' ? '#ffffff' : selected.color,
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
                                    } : { display: "flex", flexDirection: "column" as const, maxHeight: "calc(100vh - 80px)", height: "80vh", overflow: "hidden", position: "sticky" as const, top: 0, minWidth: 0 }),
                                }}
                                onClick={isMobile ? (e: React.MouseEvent) => e.stopPropagation() : undefined}
                            >
                                    {/* Editor Header */}
                                <div style={{ padding: isMobile ? "14px 16px" : "18px 24px", background: "rgba(255, 255, 255, 0.97)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(229, 231, 238, 0.7)", flexShrink: 0 }}>
                                    {/* Top bar: Label + Save status + Action buttons */}
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                            <Edit3 size={isMobile ? 15 : 16} color="#10B981" />
                                            <span style={{ fontSize: isMobile ? 11 : 12, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                                                Spreadsheet Editor
                                            </span>
                                            {/* Auto-save indicator */}
                                            <AnimatePresence mode="wait">
                                                {autoSaveStatus === 'saving' && (
                                                    <motion.span key="saving" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ fontSize: 11, color: "#f59e0b", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                                                        <Loader2 size={11} className="animate-spin" /> Saving...
                                                    </motion.span>
                                                )}
                                                {autoSaveStatus === 'saved' && (
                                                    <motion.span key="saved" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} style={{ fontSize: 11, color: "#10b981", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                                                        <Check size={11} /> Saved
                                                    </motion.span>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                            <button onClick={exportToCSV} title="Export CSV" style={{ padding: isMobile ? "5px 8px" : "6px 10px", borderRadius: 8, border: "1.5px solid #e5e7eb", background: "#ffffff", cursor: "pointer", color: "#4B5563", display: "flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 600, transition: "all 0.2s" }} className="hover:bg-gray-50">
                                                <Download size={13} /> {!isMobile && "Export"}
                                            </button>
                                            {!isMobile && (
                                                <button
                                                    onClick={() => setIsExpanded(!isExpanded)}
                                                    title={isExpanded ? "Collapse" : "Expand Fullscreen"}
                                                    style={{
                                                        padding: "6px 10px", borderRadius: 8,
                                                        border: isExpanded ? "1.5px solid #10B981" : "1.5px solid #e5e7eb",
                                                        background: isExpanded ? "linear-gradient(135deg, #34D399, #059669)" : "#ffffff",
                                                        cursor: "pointer",
                                                        color: isExpanded ? "#fff" : "#4B5563",
                                                        display: "flex", alignItems: "center", justifyContent: "center",
                                                        transition: "all 0.2s",
                                                        boxShadow: isExpanded ? "0 2px 8px rgba(16,185,129,0.3)" : "none",
                                                    }}
                                                    className="hover:bg-gray-50 text-gray-600"
                                                >
                                                    {isExpanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                                                </button>
                                            )}
                                            <button onClick={() => { setSelected(null); setIsExpanded(false); }} className="hover:bg-gray-50 text-gray-600" style={{ padding: isMobile ? "5px 8px" : "6px 10px", borderRadius: 8, border: "1.5px solid #e5e7eb", background: "#ffffff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}>
                                                <X size={15} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Title input — full width */}
                                    <input
                                        style={{ ...inputStyle, width: "100%", fontSize: isMobile ? 17 : 20, fontWeight: 800, padding: isMobile ? "10px 14px" : "10px 14px", background: "rgba(249,250,251,0.8)", border: "1.5px solid #e5e7eb", borderRadius: 10, marginBottom: 12 }}
                                        value={selected.title}
                                        onChange={(e) => handleTitleChange(e.target.value)}
                                        placeholder="Sheet title..."
                                    />

                                    {/* Toolbar: Color swatches + Add Col/Row actions */}
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                                        {/* Color swatches */}
                                        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                                            {NOTE_COLORS.map((c) => (
                                                <button key={c.value} onClick={() => handleColorChange(c.value)} title={c.label} style={{
                                                    width: 24, height: 24, borderRadius: 6, border: selected.color === c.value ? "2.5px solid #10B981" : "1.5px solid rgba(229,231,238,0.8)",
                                                    background: c.value === "#ffffff" ? "linear-gradient(135deg, #ffffff, #f9fafb)" : c.value, cursor: "pointer", transition: "all 0.15s ease",
                                                    boxShadow: selected.color === c.value ? "0 0 0 3px rgba(16,185,129,0.12)" : "none",
                                                    transform: selected.color === c.value ? "scale(1.1)" : "scale(1)", flexShrink: 0,
                                                }} />
                                            ))}
                                        </div>
                                        {/* Action buttons */}
                                        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                            <button className="hover:bg-gray-50" onClick={addColumn} title="Add Column" style={{ padding: "6px 10px", borderRadius: 8, border: "1.5px solid #e5e7eb", background: "#fff", cursor: "pointer", fontWeight: 600, fontSize: 11, color: "#4B5563", display: "flex", alignItems: "center", gap: 4, transition: "all 0.15s" }}>
                                                <Plus size={11} /><ColumnsIcon size={12} />
                                            </button>
                                            <button className="hover:opacity-90 active:scale-95" onClick={addRow} title="Add Row" style={{ padding: "6px 10px", borderRadius: 8, border: "none", background: "linear-gradient(135deg, #10B981, #059669)", color: "#fff", cursor: "pointer", fontWeight: 700, fontSize: 11, display: "flex", alignItems: "center", gap: 4, boxShadow: "0 2px 8px rgba(16,185,129,0.25)", transition: "all 0.15s" }}>
                                                <Plus size={11} /><RowsIcon size={12} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Hint bar */}
                                    <div style={{ marginTop: 10, fontSize: 10, color: '#b0b5be', display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <span style={{ fontSize: 12 }}>💡</span> Right-click on rows or column headers for more options
                                    </div>
                                </div>

                                {/* Content Grid Area */}
                                <div
                                    style={{
                                        padding: isMobile ? "8px" : "16px 24px", flex: 1, overflow: "hidden", display: "flex",
                                        flexDirection: "column", width: "100%", minHeight: 0,
                                    }}
                                    onContextMenu={handleGridContextMenu}
                                >
                                    <div
                                        className="sheet-grid-container"
                                        style={{
                                            flex: 1, minHeight: 200, width: "100%", overflow: "auto",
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

                                {/* Editor Footer */}
                                <div style={{ padding: isMobile ? "10px 16px" : "12px 24px", background: "rgba(255, 255, 255, 0.97)", backdropFilter: "blur(12px)", borderTop: "1px solid rgba(229, 231, 238, 0.7)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, flexShrink: 0 }}>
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
