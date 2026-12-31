import "server-only";

import labelsEn from "../../../public/ui-labels-en.json";
import env from "@/env";
import { REVALIDATE_TAGS } from "@/constants";
import type { UiLabel, UiLabels } from "@/types";

const localLabels = labelsEn as UiLabels;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseRemoteLabels(value: unknown): Partial<Record<string, UiLabel>> {
  if (!isRecord(value)) return {};

  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, UiLabel] => {
      const label = entry[1];
      return (
        isRecord(label) &&
        (label.type === "STRING" || label.type === "MULTI_LINE") &&
        typeof label.value === "string"
      );
    }),
  );
}

export async function getUiLabels(): Promise<UiLabels> {
  const url = env.NEXT_PUBLIC_UI_LABEL_URL_EN;
  if (!url) return localLabels;

  try {
    const response = await fetch(url, {
      next: {
        revalidate: 3600,
        tags: [REVALIDATE_TAGS.uiLabels],
      },
    });
    if (!response.ok) return localLabels;

    const remoteLabels = parseRemoteLabels(await response.json());
    return { ...localLabels, ...remoteLabels } as UiLabels;
  } catch {
    return localLabels;
  }
}
