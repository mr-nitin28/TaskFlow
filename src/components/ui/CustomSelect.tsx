"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

const emptySubscribe = () => () => {};

export interface CustomSelectOption<T extends string = string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  description?: string;
}

interface CustomSelectProps<T extends string = string> {
  options: CustomSelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  ariaLabel?: string;
  variant?: "cream" | "surface";
  size?: "sm" | "md";
  fullWidth?: boolean;
  disabled?: boolean;
  align?: "left" | "right";
}

interface PopoverCoords {
  top?: number;
  bottom?: number;
  left: number;
  minWidth: number;
  maxWidth: number;
  openUpward: boolean;
}

/**
 * Branded dropdown control built in TaskFlow's Royal Midnight Plum & Warm Cream system.
 * Uses a viewport-aware portal popover so dropdowns work seamlessly inside modals and
 * overflow-clipped toolbars without falling back to native browser blue select menus.
 */
export default function CustomSelect<T extends string = string>({
  options,
  value,
  onChange,
  placeholder = "Select option...",
  className = "",
  triggerClassName = "",
  ariaLabel,
  variant = "cream",
  size = "md",
  fullWidth = false,
  disabled = false,
  align = "left",
}: CustomSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedIndex = options.findIndex((opt) => opt.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : options[0];

  const computeCoords = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const edgePad = 8;
    const estimatedMenuHeight = Math.min(options.length * 40 + 16, 272);

    const spaceBelow = viewportH - rect.bottom - edgePad;
    const spaceAbove = rect.top - edgePad;
    const openUpward = spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow;

    const maxWidth = Math.min(340, viewportW - edgePad * 2);
    const minWidth = Math.min(rect.width, maxWidth);

    let left = align === "right" ? rect.right - minWidth : rect.left;
    if (left + minWidth > viewportW - edgePad) {
      left = Math.max(edgePad, viewportW - minWidth - edgePad);
    }
    if (left < edgePad) {
      left = edgePad;
    }

    setCoords({
      top: openUpward ? undefined : rect.bottom + 6,
      bottom: openUpward ? viewportH - rect.top + 6 : undefined,
      left,
      minWidth,
      maxWidth,
      openUpward,
    });
  }, [align, options.length]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    computeCoords();
  }, [isOpen, computeCoords]);

  useEffect(() => {
    if (!isOpen) return;

    const handleScrollOrResize = () => {
      computeCoords();
    };

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscapeCapture = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEscapeCapture, true);

    return () => {
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEscapeCapture, true);
    };
  }, [isOpen, computeCoords]);

  const openMenu = () => {
    if (disabled || options.length === 0) return;
    computeCoords();
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setIsOpen(true);
  };

  const selectOptionAt = (idx: number) => {
    const chosen = options[idx];
    if (!chosen) return;
    onChange(chosen.value);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < options.length) {
        selectOptionAt(activeIndex);
      }
    }
  };

  const baseVariantClasses =
    variant === "surface"
      ? "bg-surface-sunken/80 hover:bg-white border-border-default text-[#2D0A35]"
      : "bg-[#FFF1D3]/65 hover:bg-[#FFF1D3] border-cream-300 text-[#2D0A35]";

  const sizeClasses = size === "sm" ? "px-3 py-1.5 rounded-xl" : "px-3.5 py-2 rounded-xl";

  return (
    <div className={`relative ${fullWidth ? "w-full block" : "inline-block"} ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel || placeholder}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={`
          flex items-center justify-between gap-2 border text-xs font-bold shadow-2xs transition-all duration-150 cursor-pointer
          focus:outline-none focus-visible:border-[#5D1C6A] focus-visible:ring-2 focus-visible:ring-[#5D1C6A]/20
          disabled:opacity-55 disabled:cursor-not-allowed
          ${fullWidth ? "w-full" : ""}
          ${sizeClasses}
          ${baseVariantClasses}
          ${isOpen ? "border-[#5D1C6A] bg-white ring-2 ring-[#5D1C6A]/20 shadow-sm" : ""}
          ${triggerClassName}
        `}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selectedOption?.icon && <span className="shrink-0 flex items-center">{selectedOption.icon}</span>}
          <span className="truncate">{selectedOption?.label || placeholder}</span>
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#CA5995]" : "text-[#7A4B85]"
          }`}
        />
      </button>

      {isClient &&
        createPortal(
          <AnimatePresence>
            {isOpen && coords && (
              <motion.div
                ref={menuRef}
                role="listbox"
                aria-label={ariaLabel || placeholder}
                initial={{ opacity: 0, y: coords.openUpward ? 6 : -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.openUpward ? 6 : -6, scale: 0.97 }}
                transition={{ duration: 0.13 }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  bottom: coords.bottom,
                  left: coords.left,
                  minWidth: coords.minWidth,
                  maxWidth: coords.maxWidth,
                  zIndex: 220,
                }}
                className="bg-white border border-border-default rounded-2xl shadow-2xl shadow-[#2D0A35]/15 ring-1 ring-[#5D1C6A]/10 p-1.5 max-h-68 overflow-y-auto space-y-0.5"
              >
                {options.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-slate-400 italic">No options available</div>
                ) : (
                  options.map((option, idx) => {
                    const isSelected = option.value === value;
                    const isFocused = idx === activeIndex;
                    return (
                      <button
                        key={`${option.value}-${idx}`}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => selectOptionAt(idx)}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-left transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-plum-50 text-[#5D1C6A] font-extrabold border border-purple-200/70"
                            : isFocused
                            ? "bg-[#FFF1D3]/70 text-[#2D0A35]"
                            : "text-[#2D0A35]/85 hover:bg-[#FFF1D3]/70 hover:text-[#2D0A35]"
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {option.icon && <span className="shrink-0 flex items-center">{option.icon}</span>}
                          <span className="min-w-0">
                            <span className="block truncate">{option.label}</span>
                            {option.description && (
                              <span className="block text-[10px] font-medium text-text-muted truncate">
                                {option.description}
                              </span>
                            )}
                          </span>
                        </span>
                        {isSelected && (
                          <Check size={14} className="text-[#CA5995] shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
