"use client";

import Link from "@/components/ui/app-link";
import useUiLabels from "@/hooks/use-ui-label";
import { findActiveItem, toSections, type NavItem } from "@/lib/portal-nav";
import NavIcon from "@/components/shell/nav-icons";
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
        "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-[var(--sidebar-item)] hover:bg-[var(--sidebar-hover)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        active?.id === item.id &&
          "bg-sidebar-accent font-semibold text-sidebar-accent-foreground hover:bg-sidebar-accent",
      )}
      href={item.href}
      onClick={onNavigate}
    >
      <NavIcon id={item.id} />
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
            <p className="px-3 pt-3 pb-1 text-[10px] font-semibold tracking-wide text-[var(--sidebar-heading)] uppercase">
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
