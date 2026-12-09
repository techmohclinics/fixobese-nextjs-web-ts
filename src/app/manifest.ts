import type { MetadataRoute } from "next";
import { getUiLabels } from "@/lib/services/ui-labels";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const labels = await getUiLabels();

  return {
    name: labels.COMMON_APP_NAME.value,
    short_name: labels.COMMON_APP_NAME.value,
    description: labels.COMMON_APP_DESCRIPTION.value,
    start_url: "/",
    display: "standalone",
    background_color: "#f6f5f1",
    theme_color: "#256e66",
  };
}
