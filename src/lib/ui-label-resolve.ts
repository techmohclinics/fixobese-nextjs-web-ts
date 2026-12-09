import { UI_LABEL } from "@/constants/uiLabels";
import type { LabelArgs, UiLabelKey, UiLabels } from "@/types";

function interpolate(
  template: string,
  values?: Record<string, string | number>,
) {
  return Object.entries(values ?? {}).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    template,
  );
}

/**
 * Single resolver for every label lookup (client hook, server helper, static).
 * Order: fetched catalogue -> bundled `UI_LABEL` constant.
 * In test mode a key missing from the fetched catalogue throws, so tests fail
 * instead of silently falling back.
 */
export function resolveUiLabel<K extends UiLabelKey>(
  labels: Partial<Record<string, { value: string }>> | undefined,
  key: K,
  ...args: LabelArgs<K>
): string {
  const remote = labels?.[key]?.value;
  if (remote === undefined && labels && process.env.NODE_ENV === "test") {
    throw new Error(`Missing UI label "${key}" in the label catalogue.`);
  }
  const template = remote ?? UI_LABEL[key];
  if (template === undefined) {
    throw new Error(`Unknown UI label "${key}".`);
  }
  return interpolate(template, args[0] as Record<string, string | number>);
}

export type { UiLabels };
