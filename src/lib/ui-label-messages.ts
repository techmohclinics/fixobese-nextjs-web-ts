import type { UiLabelKey, UiLabels } from "@/types";

export function getUiLabelValue(
  labels: UiLabels,
  key: UiLabelKey,
  values?: Record<string, string | number>,
): string {
  return Object.entries(values ?? {}).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    labels[key].value,
  );
}
