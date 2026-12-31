"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  parseListParams,
  serializeListParams,
  type ListDefaults,
  type ListParams,
} from "@/lib/list-state";
import type { PageSize } from "@/lib/api/pagination";

export const SEARCH_DEBOUNCE_MS = 250;
const LIST_KEYS = ["q", "sort", "dir", "size", "page"];

/**
 * List state kept in the URL so sort, filter, size and page survive reload and
 * Back. The search box is local and debounced (250 ms) into `q`.
 */
export default function useListState(defaults: ListDefaults) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const searchKey = search.toString();
  const { sort: defaultSort, dir: defaultDir } = defaults;
  const params = useMemo(
    () =>
      parseListParams(new URLSearchParams(searchKey), {
        sort: defaultSort,
        dir: defaultDir,
      }),
    [searchKey, defaultSort, defaultDir],
  );

  const [query, setQuery] = useState(params.q);
  const [seenQ, setSeenQ] = useState(params.q);
  const [pushedQ, setPushedQ] = useState(params.q);
  // External change (Back/Forward): adopt it unless it is our own debounced push.
  if (params.q !== seenQ) {
    setSeenQ(params.q);
    if (params.q !== pushedQ) setQuery(params.q);
  }

  const navigate = useCallback(
    (next: ListParams, mode: "push" | "replace") => {
      // Keep parameters this hook does not own (for example a screen's `chip`).
      const merged = new URLSearchParams(serializeListParams(next, defaults));
      for (const [key, value] of new URLSearchParams(searchKey))
        if (!LIST_KEYS.includes(key)) merged.set(key, value);
      const qs = merged.toString();
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (mode === "replace") router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    },
    [defaults, pathname, router, searchKey],
  );

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === params.q) return;
    const timer = setTimeout(() => {
      setPushedQ(trimmed);
      navigate({ ...params, q: trimmed, page: 1 }, "replace");
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, params, navigate]);

  return {
    params,
    query,
    setQuery,
    setSize: (size: PageSize) => navigate({ ...params, size, page: 1 }, "push"),
    setPage: (page: number) => navigate({ ...params, page }, "push"),
    toggleSort: (id: string) =>
      navigate(
        {
          ...params,
          sort: id,
          dir: params.sort === id && params.dir === "asc" ? "desc" : "asc",
          page: 1,
        },
        "push",
      ),
  };
}
