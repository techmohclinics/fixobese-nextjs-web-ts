import { UI_LABEL } from "@/constants/uiLabels";
import type { UiLabelKey } from "@/types";

export function getStaticUiLabel(
  key: UiLabelKey,
  values?: Record<string, string | number>,
): string {
  return Object.entries(values ?? {}).reduce<string>(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    UI_LABEL[key],
  );
}
