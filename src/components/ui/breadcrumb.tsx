import Link from "@/components/ui/app-link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type BreadcrumbItem = { label: ReactNode; href?: string };
type BreadcrumbProps = {
  items: BreadcrumbItem[];
  label: string;
  className?: string;
};

export default function Breadcrumb({
  items,
  label,
  className,
}: BreadcrumbProps) {
  return (
    <nav aria-label={label} className={cn("text-sm", className)}>
      <ol className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
        {items.map((item, index) => {
          const current = index === items.length - 1;
          return (
            <li className="inline-flex items-center gap-1.5" key={index}>
              {index > 0 ? (
                <ChevronRight aria-hidden="true" className="size-3.5" />
              ) : null}
              {item.href && !current ? (
                <Link
                  className="rounded-sm hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  href={item.href}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={current ? "page" : undefined}
                  className={
                    current ? "font-medium text-foreground" : undefined
                  }
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
