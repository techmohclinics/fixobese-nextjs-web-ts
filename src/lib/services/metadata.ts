import type { Metadata } from "next";
import env from "@/env";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import type { PlainUiLabelKey } from "@/types";

type UiLabelMetadataKeys = {
  title: PlainUiLabelKey;
  description: PlainUiLabelKey;
  keywords?: PlainUiLabelKey;
  canonical?: string;
};

export function generateCanonical(path = ""): string {
  return new URL(path, `${env.NEXT_PUBLIC_APP_URL}/`).toString();
}

export function generateUiLabelMetadata(
  keys: UiLabelMetadataKeys,
  metadata: Metadata = {},
) {
  return async (): Promise<Metadata> => {
    const labels = await getUiLabels();
    const keywords = keys.keywords
      ? getUiLabelValue(labels, keys.keywords)
          .split(",")
          .map((keyword) => keyword.trim())
          .filter(Boolean)
      : undefined;

    return {
      ...metadata,
      title: getUiLabelValue(labels, keys.title),
      description: getUiLabelValue(labels, keys.description),
      ...(keywords ? { keywords } : {}),
      ...(keys.canonical
        ? {
            alternates: {
              ...metadata.alternates,
              canonical: generateCanonical(keys.canonical),
            },
          }
        : {}),
    };
  };
}
