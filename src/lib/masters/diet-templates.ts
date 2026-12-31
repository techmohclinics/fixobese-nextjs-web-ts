import { z } from "zod";

/** Whole-number ranges the ERP enforces for a template's starting targets. */
export const TEMPLATE_RANGES = {
  calories: [800, 4000],
  protein: [20, 300],
  carbohydrate: [20, 500],
  fat: [10, 200],
  fibre: [5, 80],
} as const;
export type TemplateMacro = keyof typeof TEMPLATE_RANGES;
export const TEMPLATE_MACROS = Object.keys(TEMPLATE_RANGES) as TemplateMacro[];

export type DietTemplateRow = {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbohydrate: number;
  fat: number;
  fibre: number;
  modified: string;
  updated: string;
};

const row = z.object({
  id: z.string(),
  template: z.string(),
  calories: z.number(),
  protein: z.number(),
  carbohydrate: z.number(),
  fat: z.number(),
  fibre: z.number(),
  modified: z.string(),
  updated: z.string(),
});
const toRow = (r: z.infer<typeof row>): DietTemplateRow => ({
  id: r.id,
  name: r.template,
  calories: r.calories,
  protein: r.protein,
  carbohydrate: r.carbohydrate,
  fat: r.fat,
  fibre: r.fibre,
  modified: r.modified,
  updated: r.updated,
});
export const mapDietTemplates = (data: unknown): DietTemplateRow[] =>
  z
    .object({ diet_templates: z.array(row) })
    .parse(data)
    .diet_templates.map(toRow);
export const mapDietTemplate = (data: unknown): DietTemplateRow =>
  toRow(row.parse(data));

const whole = (macro: TemplateMacro) =>
  z
    .number()
    .int()
    .min(TEMPLATE_RANGES[macro][0])
    .max(TEMPLATE_RANGES[macro][1]);
export const dietTemplateInput = z.object({
  id: z.string().min(1).max(140).nullish(),
  modified: z.string().max(40).nullish(),
  name: z.string().trim().min(1).max(60),
  calories: whole("calories"),
  protein: whole("protein"),
  carbohydrate: whole("carbohydrate"),
  fat: whole("fat"),
  fibre: whole("fibre"),
});
export const toDietTemplateBody = (i: z.infer<typeof dietTemplateInput>) => ({
  ...(i.id ? { id: i.id, modified: i.modified ?? null } : {}),
  template: i.name,
  calories: i.calories,
  protein: i.protein,
  carbohydrate: i.carbohydrate,
  fat: i.fat,
  fibre: i.fibre,
});
