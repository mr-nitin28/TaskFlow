"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, Edit3 } from "lucide-react";

export interface ContextMenuState {
  x: number;
  y: number;
  type: "row" | "column" | "cell";
  rowIdx?: number;
  colKey?: string;
  colName?: string;
}

interface ContextMenuProps {
  menu: ContextMenuState;
  onClose: () => void;
  onAction: (action: string, payload?: unknown) => void;
}

const itemCls = "flex items-center gap-2 px-4 py-2 mx-1 rounded-md cursor-pointer text-[13px] font-medium text-text-primary transition-colors hover:bg-surface-raised";
const dangerCls = "flex items-center gap-2 px-4 py-2 mx-1 rounded-md cursor-pointer text-[13px] font-medium text-brand-danger transition-colors hover:bg-danger-50";
const sepCls = "h-px bg-border-light mx-2 my-1";

export default function ContextMenu({ menu, onClose, onAction }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: menu.x, top: menu.y, opacity: 0 });

  useEffect(() => {
    if (menuRef.current) {
      let { x, y } = menu;
      const rect = menuRef.current.getBoundingClientRect();
      const margin = 12;
      
      if (x + rect.width > window.innerWidth) {
        x = window.innerWidth - rect.width - margin;
      }
      if (y + rect.height > window.innerHeight) {
        y = window.innerHeight - rect.height - margin;
      }
      
      setPos({ left: x, top: y, opacity: 1 });
    }
  }, [menu]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const fire = (action: string, payload?: unknown) => { onAction(action, payload); onClose(); };

  return (
    <div
      ref={menuRef}
      className="fixed z-[9999] bg-surface rounded-xl py-1.5 border border-border-default shadow-[0_8px_30px_rgba(0,0,0,0.12),0_2px_8px_rgba(0,0,0,0.06)] min-w-[180px] animate-[fadeIn_0.12s_ease]"
      style={{ left: pos.left, top: pos.top, opacity: pos.opacity, transition: "opacity 0.1s ease" }}
    >
      {/* Row context */}
      {(menu.type === "row" || menu.type === "cell") && (
        <>
          <div className={itemCls} onClick={() => fire("insertRowAbove", menu.rowIdx)}><Plus size={14} /> Insert row above</div>
          <div className={itemCls} onClick={() => fire("insertRowBelow", menu.rowIdx)}><Plus size={14} /> Insert row below</div>
          <div className={sepCls} />
          <div className={dangerCls} onClick={() => fire("deleteRow", menu.rowIdx)}><Trash2 size={14} /> Delete row {(menu.rowIdx ?? 0) + 1}</div>
        </>
      )}

      {/* Column context */}
      {menu.type === "column" && (
        <>
          <div className={itemCls} onClick={() => fire("renameColumn", menu.colKey)}><Edit3 size={14} /> Rename &ldquo;{menu.colName}&rdquo;</div>
          <div className={sepCls} />
          <div className={itemCls} onClick={() => fire("insertColumnLeft", menu.colKey)}><Plus size={14} /> Insert column left</div>
          <div className={itemCls} onClick={() => fire("insertColumnRight", menu.colKey)}><Plus size={14} /> Insert column right</div>
          <div className={sepCls} />
          <div className={dangerCls} onClick={() => fire("deleteColumn", menu.colKey)}><Trash2 size={14} /> Delete column</div>
        </>
      )}

      {/* Cell also allows column delete if not #id */}
      {menu.type === "cell" && menu.colKey && menu.colKey !== "id" && (
        <>
          <div className={sepCls} />
          <div className={dangerCls} onClick={() => fire("deleteColumn", menu.colKey)}><Trash2 size={14} /> Delete column</div>
        </>
      )}
    </div>
  );
}
