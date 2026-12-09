"use client";

import Link from "next/link";
import useUiLabels from "@/hooks/use-ui-label";
import { findActiveItem, toSections, type NavItem } from "@/lib/portal-nav";
import { cn } from "@/lib/utils";

/** Grouped menu: group headers are plain text, items are links with `aria-current`. */
export default function NavMenu({
  items,
  onNavigate,
  pathname,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  const { getUiLabel } = useUiLabels();
  const active = findActiveItem(items, pathname);
  const link = (item: NavItem) => (
    <Link
      aria-current={active?.id === item.id ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-sidebar-foreground/90 hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        active?.id === item.id &&
          "bg-sidebar-accent text-sidebar-accent-foreground",
      )}
      href={item.href}
      onClick={onNavigate}
    >
      {getUiLabel(item.labelKey)}
    </Link>
  );

  return (
    <ul className="grid gap-1">
      {toSections(items).map((section) =>
        section.type === "item" ? (
          <li key={section.item.id}>{link(section.item)}</li>
        ) : (
          <li key={section.groupKey}>
            <p className="px-3 pt-3 pb-1 text-xs font-semibold tracking-wide text-sidebar-foreground/70 uppercase">
              {getUiLabel(section.groupKey)}
            </p>
            <ul className="grid gap-1">
              {section.items.map((item) => (
                <li key={item.id}>{link(item)}</li>
              ))}
            </ul>
          </li>
        ),
      )}
    </ul>
  );
}
