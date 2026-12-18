import { z } from "zod";

/**
 * Booking wizard data (ADM-059 to ADM-063). The practitioner list is the contract the ERP team
 * promised on 2026-12-17 (`portal.scheduling.practitioners`); it is not in guide v4 yet, so
 * the route answers 503 until it ships and the doctor step shows its error state.
 */
export const BOOK_SERVICES = ["endocrinologist", "nutritionist"] as const;
export type BookService = (typeof BOOK_SERVICES)[number];

const practitioner = z.object({
  id: z.string(),
  name: z.string(),
  years: z.number().nullish(),
  sees: z.array(z.enum(["in_person", "online"])).default(["in_person"]),
  bookable_in_app: z.boolean().default(true),
  next_free: z
    .object({
      in_person: z.string().nullish(),
      online: z.string().nullish(),
    })
    .nullish(),
});
const practitioners = z.union([
  z.array(practitioner),
  z.object({ practitioners: z.array(practitioner) }),
]);

export type Practitioner = {
  id: string;
  name: string;
  years: number | null;
  inPerson: boolean;
  online: boolean;
  /** False: the clinic's front desk books them, but staff can still choose them. */
  bookableInApp: boolean;
  nextFree: { inPerson: string | null; online: string | null };
};

export const mapPractitioners = (data: unknown): Practitioner[] => {
  const parsed = practitioners.parse(data);
  const list = Array.isArray(parsed) ? parsed : parsed.practitioners;
  return list.map((p) => ({
    id: p.id,
    name: p.name,
    years: p.years ?? null,
    inPerson: p.sees.includes("in_person"),
    online: p.sees.includes("online"),
    bookableInApp: p.bookable_in_app,
    nextFree: {
      inPerson: p.next_free?.in_person ?? null,
      online: p.next_free?.online ?? null,
    },
  }));
};

const after = z.object({
  nutritionist: z.object({ id: z.string(), name: z.string() }).nullable(),
  starts_at: z.string().nullable(),
});
export type NutritionistAfter = {
  name: string | null;
  startsAt: string | null;
};
/** `scheduling.nutritionist_after`: a preview only; `book` may choose differently. */
export const mapNutritionistAfter = (data: unknown): NutritionistAfter => {
  const d = after.parse(data);
  return { name: d.nutritionist?.name ?? null, startsAt: d.starts_at };
};

const named = z.union([
  z.string(),
  z.object({ id: z.string().optional(), name: z.string().nullish() }),
]);
const nameOf = (v: z.infer<typeof named> | undefined | null) =>
  !v ? null : typeof v === "string" ? v : (v.name ?? v.id ?? null);
const visit = z.object({
  appointment: z.string(),
  practitioner: named.optional(),
  starts_at: z.string(),
  minutes: z.number().optional(),
  mode: z.string().optional(),
});
const booked = visit.extend({
  clinic: named.optional(),
  paired: visit.nullish(),
});
export type BookedVisit = {
  id: string;
  practitioner: string | null;
  startsAt: string;
  online: boolean;
};
export type Booked = BookedVisit & {
  clinic: string | null;
  paired: BookedVisit | null;
};
const mapVisit = (v: z.infer<typeof visit>): BookedVisit => ({
  id: v.appointment,
  practitioner: nameOf(v.practitioner),
  startsAt: v.starts_at,
  online: v.mode === "online",
});
export const mapBooked = (data: unknown): Booked => {
  const d = booked.parse(data);
  return {
    ...mapVisit(d),
    clinic: nameOf(d.clinic),
    paired: d.paired ? mapVisit(d.paired) : null,
  };
};
