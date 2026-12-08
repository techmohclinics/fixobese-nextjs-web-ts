"use client";

import type { UiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";

type LabelTextProps = {
  id: UiLabelKey;
  values?: Record<string, string | number>;
  as?: "span" | "p" | "strong";
};

export default function LabelText({
  id,
  values,
  as: Element = "span",
}: LabelTextProps) {
  const { getUiLabel } = useUiLabels();
  return <Element>{getUiLabel(id, values)}</Element>;
}
