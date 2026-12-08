"use client";

import { useCallback } from "react";
import { UI_LABEL } from "@/constants/uiLabels";
import type { LabelTranslator } from "@/types";
import { useApp } from "@/providers/app-provider";

export default function useUiLabels() {
  const { uiLabels } = useApp();

  const getUiLabel = useCallback<LabelTranslator>(
    (key, values) => {
      const template = uiLabels[key]?.value ?? UI_LABEL[key];
      return Object.entries(values ?? {}).reduce(
        (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
        template,
      );
    },
    [uiLabels],
  );

  return { getUiLabel };
}
