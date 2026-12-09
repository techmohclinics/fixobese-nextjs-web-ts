import { resolveUiLabel } from "@/lib/ui-label-resolve";
import type { LabelArgs, UiLabelKey } from "@/types";

/** Bundled-constant lookup for places that cannot read the fetched catalogue. */
export function getStaticUiLabel<K extends UiLabelKey>(
  key: K,
  ...args: LabelArgs<K>
): string {
  return resolveUiLabel(undefined, key, ...args);
}
