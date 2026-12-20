"use client";

import type { OnChangeFn, SortingState } from "@tanstack/react-table";
import { useCallback, useMemo, useState } from "react";
import { DEFAULT_PAGE_SIZE, type SortField, formatSort } from "@/lib/shared/pagination";

/** What a list query sends: also the tail of its query key, so each page caches on its own. */
export interface ListParams {
  page: number;
  pageSize: number;
  sort?: string;
  q?: string;
}

export const sortingToFields = (sorting: SortingState): SortField[] =>
  sorting.map((s) => ({ field: s.id, direction: s.desc ? "desc" : "asc" }));

/** `?page=…&pageSize=…&sort=…&q=…` for `api()`; empty values are left out. */
export const listSearchParams = (params: ListParams): string => {
  const search = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) });
  if (params.sort) search.set("sort", params.sort);
  if (params.q) search.set("q", params.q);
  return search.toString();
};

export interface ListStateOptions {
  pageSize?: number;
  sorting?: SortingState;
}

/**
 * Page, page size, sorting and search for a server-paginated DataTable. Changing the sort,
 * search or page size goes back to page 1.
 */
export const useListState = ({ pageSize: initialPageSize = DEFAULT_PAGE_SIZE, sorting: initialSorting = [] }: ListStateOptions = {}) => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const [sorting, setSortingState] = useState<SortingState>(initialSorting);
  const [search, setSearchState] = useState("");

  const setSorting = useCallback<OnChangeFn<SortingState>>((updater) => {
    setSortingState(updater);
    setPage(1);
  }, []);

  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setPage(1);
  }, []);

  const setSearch = useCallback((value: string) => {
    setSearchState(value);
    setPage(1);
  }, []);

  const params = useMemo<ListParams>(
    () => ({ page, pageSize, sort: formatSort(sortingToFields(sorting)), q: search || undefined }),
    [page, pageSize, sorting, search],
  );

  return { params, page, setPage, pageSize, setPageSize, sorting, setSorting, search, setSearch };
};

export type ListState = ReturnType<typeof useListState>;
