import type { Metadata } from "next";
import ComponentShowcase from "@/components/showcase/component-showcase";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return {
    title: getUiLabelValue(labels, "META_COMPONENTS_TITLE"),
    description: getUiLabelValue(labels, "META_COMPONENTS_DESCRIPTION"),
  };
}

export default function ComponentsPage() {
  return <ComponentShowcase />;
}
