import type { ReactNode } from "react";
import type { UiLabel, UiLabelKey, UiLabels } from "@/constants/uiLabels";

export type { UiLabel, UiLabelKey, UiLabels };
export type {
  ApiEnvelope,
  ApiFailure,
  ApiParams,
  ApiRequestOptions,
  ApiSuccess,
} from "@/types/api";

export type LayoutProps = { children: ReactNode };

export type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

export type LabelTranslator = (
  key: UiLabelKey,
  values?: Record<string, string | number>,
) => string;
