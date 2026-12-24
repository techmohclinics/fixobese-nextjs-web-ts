import { z } from "zod";
import {
  TEMPLATE_RANGES,
  type TemplateMacro,
} from "@/lib/masters/diet-templates";

export { TEMPLATE_RANGES as MACRO_RANGES };
export const MACROS = Object.keys(TEMPLATE_RANGES) as TemplateMacro[];

const int = z.number().int();

const erpTarget = z.object({
  calories: int,
  protein: int,
  carbohydrate: int,
  fat: int,
  fibre: int,
  effective_from: z.string(),
  set_by_name: z.string().nullable(),
  template: z.string().nullable(),
});
const erpWarning = z
  .object({ calories: int, energy: int, message: z.string(), percent: int })
  .nullable();

export type Targets = Record<TemplateMacro, number>;
export type SavedTarget = Targets & {
  effectiveFrom: string;
  setByName: string | null;
  template: string | null;
};
export type TargetWarning = { message: string; percent: number };
export type PatientTargets = {
  current: SavedTarget | null;
  history: SavedTarget[];
  hadConsult: boolean;
  warning: TargetWarning | null;
};

const target = (t: z.infer<typeof erpTarget>): SavedTarget => ({
  calories: t.calories,
  protein: t.protein,
  carbohydrate: t.carbohydrate,
  fat: t.fat,
  fibre: t.fibre,
  effectiveFrom: t.effective_from,
  setByName: t.set_by_name,
  template: t.template,
});
const warning = (w: z.infer<typeof erpWarning>): TargetWarning | null =>
  w ? { message: w.message, percent: w.percent } : null;

export function mapPatientTargets(input: unknown): PatientTargets {
  const d = z
    .object({
      current: erpTarget.nullable(),
      history: z.array(erpTarget),
      had_consult: z.boolean(),
      warning: erpWarning,
    })
    .parse(input);
  return {
    current: d.current ? target(d.current) : null,
    history: d.history.map(target),
    hadConsult: d.had_consult,
    warning: warning(d.warning),
  };
}

export type SavedTargets = {
  target: SavedTarget;
  warning: TargetWarning | null;
};
export function mapSaved(input: unknown): SavedTargets {
  const d = z.object({ target: erpTarget, warning: erpWarning }).parse(input);
  return { target: target(d.target), warning: warning(d.warning) };
}

export const saveInput = z.object({
  calories: int,
  protein: int,
  carbohydrate: int,
  fat: int,
  fibre: int,
  template: z.string().max(140).nullable().default(null),
});

export type SevenDay = {
  date: string;
  calories: number;
  target: number | null;
  over: boolean;
  logged: boolean;
};
export type SevenDays = {
  target: number | null;
  message: string | null;
  days: SevenDay[];
};
export function mapSevenDays(input: unknown): SevenDays {
  const d = z
    .object({
      target: int.nullable(),
      message: z.string().nullable(),
      days: z.array(
        z.object({
          date: z.string(),
          calories: int,
          target: int.nullable(),
          over: z.boolean(),
          logged: z.boolean(),
        }),
      ),
    })
    .parse(input);
  return d;
}

export type RecentEntry = {
  id: string;
  date: string;
  mealName: string;
  foodName: string;
  quantity: number;
  measure: string;
  calories: number;
  protein: number;
};
export type RecentLog = { entries: RecentEntry[]; empty: boolean };
export function mapRecentLog(input: unknown): RecentLog {
  const d = z
    .object({
      message: z.string().nullable(),
      entries: z.array(
        z.object({
          id: z.string(),
          date: z.string(),
          meal_name: z.string(),
          food_name: z.string(),
          quantity: z.number(),
          measure: z.string(),
          calories: int,
          protein: z.number(),
        }),
      ),
    })
    .parse(input);
  return {
    empty: d.entries.length === 0,
    entries: d.entries.map((e) => ({
      id: e.id,
      date: e.date,
      mealName: e.meal_name,
      foodName: e.food_name,
      quantity: e.quantity,
      measure: e.measure,
      calories: e.calories,
      protein: e.protein,
    })),
  };
}

/**
 * Whole-number check of what was typed (DIE-014 AC-2 to AC-4): trimmed, digits only
 * (no decimals, signs, exponents or thousands separators), inside the ERP's range.
 */
export type FieldCheck =
  | { ok: true; value: number }
  | { ok: false; reason: "required" | "whole" | "range" };
export function checkMacro(macro: TemplateMacro, text: string): FieldCheck {
  const t = text.trim();
  if (t === "") return { ok: false, reason: "required" };
  if (!/^\d+$/.test(t)) return { ok: false, reason: "whole" };
  const value = Number(t);
  const [low, high] = TEMPLATE_RANGES[macro];
  return value < low || value > high
    ? { ok: false, reason: "range" }
    : { ok: true, value };
}

/** The 4 / 4 / 9 check (DIE-014 AC-5): shown while all four values are valid; saving stays allowed. */
export function macroWarning(
  t: Targets,
): { energy: number; percent: number } | null {
  const energy = 4 * t.protein + 4 * t.carbohydrate + 9 * t.fat;
  const diff = Math.abs(energy - t.calories);
  if (diff * 100 <= 15 * t.calories) return null;
  return { energy, percent: Math.round((diff * 100) / t.calories) };
}
