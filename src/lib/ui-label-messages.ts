import { resolveUiLabel } from "@/lib/ui-label-resolve";
import type { LabelArgs, UiLabelKey, UiLabels } from "@/types";

export function getUiLabelValue<K extends UiLabelKey>(
  labels: UiLabels,
  key: K,
  ...args: LabelArgs<K>
): string {
  return resolveUiLabel(labels, key, ...args);
}
