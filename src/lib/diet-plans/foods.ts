import { z } from "zod";

const int = z.number().int();

export type FoodResult = {
  id: string;
  name: string;
  /** The default portion: its measure, weight in g and kcal. */
  measure: string;
  grams: number;
  calories: number;
  foodType: string | null;
};
export function mapFoodSearch(input: unknown): FoodResult[] {
  const d = z
    .object({
      results: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          measure: z.string(),
          grams: z.number(),
          calories: int,
          food_type: z.string().nullable(),
        }),
      ),
    })
    .parse(input);
  return d.results.map((r) => ({
    id: r.id,
    name: r.name,
    measure: r.measure,
    grams: r.grams,
    calories: r.calories,
    foodType: r.food_type,
  }));
}

export type Food = {
  id: string;
  name: string;
  defaultMeasure: string;
  portions: { measure: string; grams: number }[];
};
export function mapFood(input: unknown): Food {
  const d = z
    .object({
      id: z.string(),
      name: z.string(),
      default_measure: z.string(),
      portions: z.array(z.object({ measure: z.string(), grams: z.number() })),
    })
    .parse(input);
  return {
    id: d.id,
    name: d.name,
    defaultMeasure: d.default_measure,
    portions: d.portions,
  };
}

export type Portion = {
  foodId: string;
  name: string;
  quantity: number;
  measure: string;
  grams: number | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
};
export function mapPortion(input: unknown): Portion {
  const d = z
    .object({
      food_id: z.string(),
      food_name: z.string(),
      quantity: z.number(),
      measure: z.string(),
      grams: z.number().nullable(),
      calories: int,
      protein: z.number(),
      carbs: z.number(),
      fat: z.number(),
      fibre: z.number(),
    })
    .parse(input);
  return {
    foodId: d.food_id,
    name: d.food_name,
    quantity: d.quantity,
    measure: d.measure,
    grams: d.grams,
    calories: d.calories,
    protein: d.protein,
    carbs: d.carbs,
    fat: d.fat,
    fibre: d.fibre,
  };
}
