"use client";

import { useEffect, useMemo, useRef } from "react";

export interface Debounced<A extends unknown[]> {
  (...args: A): void;
  cancel: () => void;
}

/**
 * A stable function that calls the latest `fn` once calls stop for `delayMs`. Pending calls are
 * dropped on unmount and by `cancel()`.
 */
export const useDebouncedCallback = <A extends unknown[]>(fn: (...args: A) => void, delayMs: number): Debounced<A> => {
  const latest = useRef(fn);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    latest.current = fn;
  }, [fn]);

  const debounced = useMemo(() => {
    const call = ((...args: A) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => latest.current(...args), delayMs);
    }) as Debounced<A>;
    call.cancel = () => clearTimeout(timer.current);
    return call;
  }, [delayMs]);

  useEffect(() => debounced.cancel, [debounced]);

  return debounced;
};
