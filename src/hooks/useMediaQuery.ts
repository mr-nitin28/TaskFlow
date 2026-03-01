"use client";

import { useState, useEffect } from "react";

/**
 * Returns true when viewport width is below the given breakpoint.
 * SSR-safe: defaults to false (desktop) until mounted.
 */
function useMediaQuery(maxWidth: number): boolean {
    const [matches, setMatches] = useState(false);

    useEffect(() => {
        const mql = window.matchMedia(`(max-width: ${maxWidth}px)`);
        const handler = (e: MediaQueryListEvent | MediaQueryList) => setMatches(e.matches);
        handler(mql); // initial check
        mql.addEventListener("change", handler as (e: MediaQueryListEvent) => void);
        return () => mql.removeEventListener("change", handler as (e: MediaQueryListEvent) => void);
    }, [maxWidth]);

    return matches;
}

/** Small mobile: ≤ 420px (very narrow phones like iPhone SE, Galaxy S) */
export function useIsSmallMobile(): boolean {
    return useMediaQuery(420);
}

/** Mobile: ≤ 768px */
export function useIsMobile(): boolean {
    return useMediaQuery(768);
}

/** Tablet: ≤ 1024px (includes mobile) */
export function useIsTablet(): boolean {
    return useMediaQuery(1024);
}
