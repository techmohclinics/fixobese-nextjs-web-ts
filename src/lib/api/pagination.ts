import { z } from "zod";
import { AppError } from "@/lib/errors/app-error";

export const PAGE_SIZES = [20, 100, 500, 2500] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 20;

export function isPageSize(value: number): value is PageSize {
  return (PAGE_SIZES as readonly number[]).includes(value);
}

/** Query params for a list call; rejects invalid sizes before anything is sent. */
export function buildListParams(page: number, pageSize: number) {
  if (!Number.isInteger(page) || page < 1 || !isPageSize(pageSize)) {
    throw new AppError({ kind: "validation", code: "invalid_pagination" });
  }
  return { page, pageSize };
}

/** Standard list envelope; `total` is mandatory. */
export function paginatedSchema<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    total: z.number().int().min(0),
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1),
  });
}

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};
