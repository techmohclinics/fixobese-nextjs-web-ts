import type { LabelTranslator } from "@/types";
import type { UiLabelKey } from "@/types";

export const BANDS = [
  "MINIMAL",
  "LOW",
  "MODERATE",
  "HIGH",
  "VERY_HIGH",
] as const;
export type Band = (typeof BANDS)[number];
export type BandTone = "success" | "info" | "warning" | "danger";

/** Raised for a score the backend should never send (outside 0-100 or not whole). */
export class InvalidScoreError extends Error {
  constructor(readonly value: number) {
    super("invalid_score");
    this.name = "InvalidScoreError";
  }
}

/** 0-15 Minimal, 16-30 Low, 31-50 Moderate, 51-70 High, 71-100 Very high. */
export function bandFor(percent: number): Band {
  if (!Number.isInteger(percent) || percent < 0 || percent > 100)
    throw new InvalidScoreError(percent);
  if (percent <= 15) return "MINIMAL";
  if (percent <= 30) return "LOW";
  if (percent <= 50) return "MODERATE";
  if (percent <= 70) return "HIGH";
  return "VERY_HIGH";
}

/** Colour is never the only carrier: the badge always shows the band name too. */
export const BAND_TONE: Record<Band, BandTone> = {
  MINIMAL: "success",
  LOW: "success",
  MODERATE: "info",
  HIGH: "warning",
  VERY_HIGH: "danger",
};

export const BAND_LABEL_KEY = {
  MINIMAL: "PATIENT_BAND_MINIMAL_BADGE",
  LOW: "PATIENT_BAND_LOW_BADGE",
  MODERATE: "PATIENT_BAND_MODERATE_BADGE",
  HIGH: "PATIENT_BAND_HIGH_BADGE",
  VERY_HIGH: "PATIENT_BAND_VERY_HIGH_BADGE",
} as const satisfies Record<Band, UiLabelKey>;

/** '57% High', or '—' while steps 1-5 are not all done (never '0%'). */
export function formatScore(
  percent: number | null | undefined,
  stepsComplete: boolean,
  t: LabelTranslator,
) {
  if (!stepsComplete || percent === null || percent === undefined)
    return t("PATIENT_VALUE_NONE_LABEL");
  return t("PATIENT_SCORE_VALUE_LABEL", {
    percent,
    band: t(BAND_LABEL_KEY[bandFor(percent)]),
  });
}
