import type { PlainUiLabelKey } from "@/types";
import type { PortalRole } from "@/lib/portal-role";

/** One menu entry. Grouped items sit under a non-link group header. */
export type NavItem = {
  id: string;
  labelKey: PlainUiLabelKey;
  href: string;
  /** Group header label key; absent = top-level item. */
  groupKey?: PlainUiLabelKey;
  /** Extra path prefixes that keep this item active (for example patient details). */
  alsoActiveFor?: string[];
  /** The role's landing screen. */
  home?: boolean;
  /** Breadcrumb child shown under this item on its `alsoActiveFor` screens (patient details). */
  detailLabelKey?: PlainUiLabelKey;
};

export type RoleNavigation = { role: PortalRole; items: NavItem[] };

/** A menu with its groups resolved, in config order. */
export type NavSection =
  | { type: "item"; item: NavItem }
  | { type: "group"; groupKey: PlainUiLabelKey; items: NavItem[] };

export function toSections(items: NavItem[]): NavSection[] {
  const sections: NavSection[] = [];
  for (const item of items) {
    if (!item.groupKey) {
      sections.push({ type: "item", item });
      continue;
    }
    const last = sections[sections.length - 1];
    if (last?.type === "group" && last.groupKey === item.groupKey) {
      last.items.push(item);
    } else {
      sections.push({ type: "group", groupKey: item.groupKey, items: [item] });
    }
  }
  return sections;
}

const startsWithSegment = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

/**
 * The item for a pathname: the longest matching prefix wins, so nested routes
 * highlight their parent and patient details keep "My patients" active.
 */
export function findActiveItem(items: NavItem[], pathname: string) {
  let best: { item: NavItem; length: number } | null = null;
  for (const item of items) {
    for (const prefix of [item.href, ...(item.alsoActiveFor ?? [])]) {
      if (
        startsWithSegment(pathname, prefix) &&
        (!best || prefix.length > best.length)
      ) {
        best = { item, length: prefix.length };
      }
    }
  }
  return best?.item ?? null;
}

/** Breadcrumb parts: `{ groupKey?, screenKey }`; a home or ungrouped screen has no group. */
export function buildBreadcrumb(items: NavItem[], pathname: string) {
  const item = findActiveItem(items, pathname);
  if (!item) return null;
  const onDetail =
    item.detailLabelKey &&
    (item.alsoActiveFor ?? []).some((prefix) =>
      startsWithSegment(pathname, prefix),
    );
  if (item.detailLabelKey && onDetail)
    return { groupKey: item.labelKey, screenKey: item.detailLabelKey };
  return {
    groupKey: item.home ? undefined : item.groupKey,
    screenKey: item.labelKey,
  };
}

/** "Priya Shah" -> "PS"; "Priya" -> "P"; "Ravi Kumar Patel" -> "RP"; blank -> "". */
export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const first = Array.from(parts[0])[0];
  const last = parts.length > 1 ? Array.from(parts[parts.length - 1])[0] : "";
  return `${first}${last}`.toUpperCase();
}
