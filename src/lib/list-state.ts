import {
  DEFAULT_PAGE_SIZE,
  isPageSize,
  type PageSize,
} from "@/lib/api/pagination";

/** URL-backed list state (FND-013): `q`, `sort`, `dir`, `size`, `page`. */
export type SortDir = "asc" | "desc";
export type ListParams = {
  q: string;
  sort: string;
  dir: SortDir;
  size: PageSize;
  page: number;
};
export type ListDefaults = { sort: string; dir: SortDir };

type SearchLike = { get(name: string): string | null };

export function parseListParams(
  search: SearchLike,
  defaults: ListDefaults,
): ListParams {
  const size = Number(search.get("size"));
  const page = Number(search.get("page"));
  const dir = search.get("dir");
  return {
    q: (search.get("q") ?? "").trim(),
    sort: search.get("sort") || defaults.sort,
    dir: dir === "asc" || dir === "desc" ? dir : defaults.dir,
    // Anything outside 20/100/500/2500 falls back to 20.
    size: isPageSize(size) ? size : DEFAULT_PAGE_SIZE,
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

/** Query string with defaults omitted so URLs stay short. */
export function serializeListParams(
  params: ListParams,
  defaults: ListDefaults,
) {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.sort !== defaults.sort) search.set("sort", params.sort);
  if (params.dir !== defaults.dir || params.sort !== defaults.sort) {
    search.set("dir", params.dir);
  }
  if (params.size !== DEFAULT_PAGE_SIZE)
    search.set("size", String(params.size));
  if (params.page > 1) search.set("page", String(params.page));
  return search.toString();
}

/** Case-insensitive "contains" on ID or name; the query is trimmed. */
export function matchesQuery(q: string, id: string, name: string) {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return (
    id.toLowerCase().includes(needle) || name.toLowerCase().includes(needle)
  );
}

export type SortValue = string | number | Date | null | undefined;

function comparable(value: SortValue) {
  if (value instanceof Date) return value.getTime();
  return value;
}

/** Stable sort; empty values go last in either direction. */
export function sortRows<T>(
  rows: T[],
  valueOf: (row: T) => SortValue,
  dir: SortDir,
) {
  const sign = dir === "asc" ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index, value: comparable(valueOf(row)) }))
    .sort((a, b) => {
      const aEmpty =
        a.value === null || a.value === undefined || a.value === "";
      const bEmpty =
        b.value === null || b.value === undefined || b.value === "";
      if (aEmpty || bEmpty)
        return aEmpty === bEmpty ? a.index - b.index : aEmpty ? 1 : -1;
      const result =
        typeof a.value === "number" && typeof b.value === "number"
          ? a.value - b.value
          : String(a.value).localeCompare(String(b.value), undefined, {
              sensitivity: "base",
              numeric: true,
            });
      return result === 0 ? a.index - b.index : result * sign;
    })
    .map((entry) => entry.row);
}

export function paginateRows<T>(rows: T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const safePage = Math.min(page, pages);
  return {
    page: safePage,
    pages,
    items: rows.slice((safePage - 1) * size, safePage * size),
  };
}

/** Client-side fallback: filter on ID/name, then sort (no sort when `valueOf` is absent). */
export function filterAndSort<T>(
  rows: T[],
  q: string,
  getId: (row: T) => string,
  getName: (row: T) => string,
  valueOf: ((row: T) => SortValue) | undefined,
  dir: SortDir,
) {
  const matched = rows.filter((row) =>
    matchesQuery(q, getId(row), getName(row)),
  );
  return valueOf ? sortRows(matched, valueOf, dir) : matched;
}
