"use client";

import { useCallback } from "react";
import type { LabelTranslator } from "@/types";
import { resolveUiLabel } from "@/lib/ui-label-resolve";
import { useApp } from "@/providers/app-provider";

export default function useUiLabels() {
  const { uiLabels, portalRoleLabelKey } = useApp();

  const getUiLabel = useCallback<LabelTranslator>(
    (key, ...args) => resolveUiLabel(uiLabels, key, ...args),
    [uiLabels],
  );

  /** Display name of the role this portal deployment serves, from the catalogue. */
  const portalRole = getUiLabel(portalRoleLabelKey);

  return { getUiLabel, portalRole };
}
