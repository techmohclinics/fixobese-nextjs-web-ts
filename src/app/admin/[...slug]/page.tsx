import { notFound } from "next/navigation";
import { requireRoute } from "@/lib/auth/route-access";
import { RouteForbidden } from "@/components/shell/route-states";

export const dynamic = "force-dynamic";

/**
 * Every Admin menu route that has no screen yet. The capability gate runs first,
 * so a person without the capability sees the forbidden state and never learns
 * whether the screen exists; with it, the page is not found until it is built.
 * A screen that is built gets its own `page.tsx`, which calls `requireRoute` too.
 */
export default async function AdminRoute({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const { item, allowed } = await requireRoute(
    "admin",
    `/admin/${slug.join("/")}`,
  );
  if (item && !allowed) return <RouteForbidden />;
  notFound();
}
