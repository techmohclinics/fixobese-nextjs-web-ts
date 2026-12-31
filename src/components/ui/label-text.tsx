"use client";

import type {
  LabelArgs,
  LabelPlaceholders,
  LabelValues,
  UiLabelKey,
} from "@/types";
import useUiLabels from "@/hooks/use-ui-label";

type LabelTextProps<K extends UiLabelKey> = {
  id: K;
  as?: "span" | "p" | "strong";
} & ([LabelPlaceholders<K>] extends [never]
  ? { values?: undefined }
  : { values: LabelValues<K> });

export default function LabelText<K extends UiLabelKey>({
  id,
  values,
  as: Element = "span",
}: LabelTextProps<K>) {
  const { getUiLabel } = useUiLabels();
  const args = [values] as unknown as LabelArgs<K>;
  return <Element>{getUiLabel(id, ...args)}</Element>;
}
