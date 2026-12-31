import RouteGate from "@/components/shell/route-gate";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * Every menu route whose screen is not built yet (any role). The gate runs first, so a
 * person without the role or capability sees the forbidden state and never learns whether
 * the screen exists; with it, the page is not found until the screen is built. A screen
 * that is built gets its own `page.tsx`, wrapped in `RouteGate` with its own URL.
 */
export default async function UnbuiltRoute({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  return <RouteGate route={`/${slug.join("/")}`}>{() => notFound()}</RouteGate>;
}
