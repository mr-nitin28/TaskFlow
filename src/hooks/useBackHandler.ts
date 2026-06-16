"use client";

import { useEffect, useRef } from "react";

/**
 * Global LIFO stack of back-handlers.
 * When the user presses the browser back button, only the topmost
 * handler fires — this gives correct ordering for nested panels
 * (e.g. fullscreen on top of editor).
 */
interface StackEntry {
  id: number;
  onBack: () => void;
}

const stack: StackEntry[] = [];
let nextId = 1;
let listenerAttached = false;
let skipCount = 0; // How many upcoming popstate events to ignore (from programmatic history.back)

function ensureGlobalListener() {
  if (listenerAttached || typeof window === "undefined") return;
  listenerAttached = true;

  window.addEventListener("popstate", () => {
    if (skipCount > 0) {
      skipCount--;
      return;
    }
    // Pop the topmost handler and call it
    const top = stack.pop();
    if (top) top.onBack();
  });
}

/**
 * Intercepts the browser back button when `isActive` is true.
 *
 * - When `isActive` becomes true → pushes a history entry
 * - When user presses back while active → calls `onBack` instead of navigating away
 * - When `isActive` becomes false (programmatic close) → pops the history entry cleanly
 *
 * Supports nesting: multiple `useBackHandler` calls stack correctly (LIFO order).
 */
export function useBackHandler(isActive: boolean, onBack: () => void): void {
  const onBackRef = useRef(onBack);
  const entryIdRef = useRef<number | null>(null);

  // Keep callback ref fresh
  useEffect(() => {
    onBackRef.current = onBack;
  });

  // Attach global listener once
  useEffect(() => {
    ensureGlobalListener();
  }, []);

  useEffect(() => {
    if (isActive && entryIdRef.current === null) {
      // Panel opened — push history entry and register handler
      const id = nextId++;
      entryIdRef.current = id;
      window.history.pushState({ __bh: id }, "");
      stack.push({
        id,
        onBack: () => {
          entryIdRef.current = null;
          onBackRef.current();
        },
      });
    }

    if (!isActive && entryIdRef.current !== null) {
      // Panel closed programmatically — remove from stack and pop history entry
      const id = entryIdRef.current;
      entryIdRef.current = null;
      const idx = stack.findIndex((e) => e.id === id);
      if (idx >= 0) {
        stack.splice(idx, 1);
        skipCount++;
        window.history.back();
      }
    }
  }, [isActive]);

  // Cleanup on unmount while still active
  useEffect(() => {
    return () => {
      if (entryIdRef.current !== null) {
        const id = entryIdRef.current;
        entryIdRef.current = null;
        const idx = stack.findIndex((e) => e.id === id);
        if (idx >= 0) {
          stack.splice(idx, 1);
          skipCount++;
          window.history.back();
        }
      }
    };
  }, []);
}
