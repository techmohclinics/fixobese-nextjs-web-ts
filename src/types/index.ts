import type { ReactNode } from "react";
import type {
  UI_LABEL,
  UiLabel,
  UiLabelKey,
  UiLabels,
} from "@/constants/uiLabels";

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

type Placeholders<S extends string> =
  S extends `${string}{${infer Name}}${infer Rest}`
    ? Name | Placeholders<Rest>
    : never;

/** Placeholder names (`{name}`) contained in the English text of a label key. */
export type LabelPlaceholders<K extends UiLabelKey> = Placeholders<
  (typeof UI_LABEL)[K]
>;

export type LabelValues<K extends UiLabelKey> = Record<
  LabelPlaceholders<K>,
  string | number
>;

/** `values` is required exactly when the label contains placeholders. */
export type LabelArgs<K extends UiLabelKey> = [LabelPlaceholders<K>] extends [
  never,
]
  ? [values?: undefined]
  : [values: LabelValues<K>];

/** Label keys whose text has no placeholders (usable without `values`). */
export type PlainUiLabelKey = {
  [K in UiLabelKey]: [LabelPlaceholders<K>] extends [never] ? K : never;
}[UiLabelKey];

export type LabelTranslator = <K extends UiLabelKey>(
  key: K,
  ...args: LabelArgs<K>
) => string;
