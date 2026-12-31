import { z } from "zod";

const MOODS = ["Very good", "Good", "Okay", "Bad", "Very bad"] as const;
const HUNGER = ["Increased", "Decreased"] as const;

const erpHistory = z.object({
  logs: z.array(
    z.object({
      date: z.string(),
      mood: z.string(),
      hunger: z.string(),
      side_effects_text: z.string(),
    }),
  ),
});

export type WellbeingLog = {
  date: string;
  /** Null for a mood outside the five known ones (shown as a dash). */
  mood: (typeof MOODS)[number] | null;
  hunger: (typeof HUNGER)[number] | null;
  /** Side effects and any "Other" text, comma-separated; "—" when none (ERP wording). */
  sideEffects: string;
};

/** `portal.wellbeing.history`: the last ten logs, newest first (the ERP limits and orders them). */
export function mapWellbeingHistory(input: unknown): WellbeingLog[] {
  return erpHistory
    .parse(input)
    .logs.slice(0, 10)
    .map((l) => ({
      date: l.date,
      mood: (MOODS as readonly string[]).includes(l.mood)
        ? (l.mood as WellbeingLog["mood"])
        : null,
      hunger: (HUNGER as readonly string[]).includes(l.hunger)
        ? (l.hunger as WellbeingLog["hunger"])
        : null,
      sideEffects: l.side_effects_text,
    }));
}
