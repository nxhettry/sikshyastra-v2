"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export type UrlPatch = Record<string, string | number | null | undefined>;

export const PAGE_SIZES = [25, 50, 100] as const;

/**
 * Screen filters kept in the URL so reload and back keep them. Changing any
 * key other than `page` sends the list back to page 1.
 */
export const useUrlState = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const get = useCallback((key: string, fallback = "") => searchParams.get(key) ?? fallback, [searchParams]);

  const set = useCallback(
    (patch: UrlPatch) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === null || value === "") params.delete(key);
        else params.set(key, String(value));
      }
      if (!("page" in patch)) params.delete("page");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const rawSize = Number(searchParams.get("size"));
  const pageSize = (PAGE_SIZES as readonly number[]).includes(rawSize) ? rawSize : PAGE_SIZES[0];

  return useMemo(() => ({ get, set, page, pageSize }), [get, set, page, pageSize]);
};
