import { z } from "zod";
import { serviceKey } from "@/lib/service-key";

/**
 * Booking wizard data (ADM-059 to ADM-063), shapes from guide v5 (W1):
 * `portal.scheduling.practitioners` and `portal.scheduling.appointment_types`.
 */
export const BOOK_SERVICES = [
  "endocrinologist",
  "dietitian",
  "gym_trainer",
  "counselling",
] as const;
export type BookService = (typeof BOOK_SERVICES)[number];

const practitioner = z.object({
  id: z.string(),
  name: z.string(),
  service: z.string().nullish(),
  service_label: z.string().nullish(),
  sees: z.array(z.enum(["in_person", "online"])).default(["in_person"]),
  next_free: z.string().nullish(),
});
const practitioners = z.object({ practitioners: z.array(practitioner) });

export type Practitioner = {
  id: string;
  name: string;
  /** A key of the service filter; null when the ERP does not know the role. */
  service: string | null;
  serviceLabel: string | null;
  inPerson: boolean;
  online: boolean;
  /** First day with a free slot (`YYYY-MM-DD`); only sent with an appointment type and a mode. */
  nextFree: string | null;
};

export const mapPractitioners = (data: unknown): Practitioner[] =>
  practitioners.parse(data).practitioners.map((p) => ({
    id: p.id,
    name: p.name,
    service: serviceKey(p.service ?? null),
    serviceLabel: p.service_label ?? null,
    inPerson: p.sees.includes("in_person"),
    online: p.sees.includes("online"),
    nextFree: p.next_free ?? null,
  }));

const typeChoice = z.object({
  id: z.string(),
  name: z.string(),
  minutes: z.number().int(),
  online_allowed: z.boolean(),
  service: z.string().nullish(),
});
export type BookAppointmentType = {
  id: string;
  name: string;
  minutes: number;
  onlineAllowed: boolean;
  service: string | null;
};
/** `portal.scheduling.appointment_types`: every type, by name; the portal books clinic-only ones too. */
export const mapAppointmentTypes = (data: unknown): BookAppointmentType[] =>
  z
    .object({ appointment_types: z.array(typeChoice) })
    .parse(data)
    .appointment_types.map((a) => ({
      id: a.id,
      name: a.name,
      minutes: a.minutes,
      onlineAllowed: a.online_allowed,
      service: serviceKey(a.service ?? null),
    }));

const afterPerson = z.object({ id: z.string(), name: z.string() }).nullable();
// `dietitian` is the new name; `nutritionist` is still sent beside it for one release.
const after = z.object({
  dietitian: afterPerson.optional(),
  nutritionist: afterPerson.optional(),
  starts_at: z.string().nullable(),
});
export type DietitianAfter = {
  name: string | null;
  startsAt: string | null;
};
/** `scheduling.dietitian_after`: a preview only; `book` may choose differently. */
export const mapDietitianAfter = (data: unknown): DietitianAfter => {
  const d = after.parse(data);
  return {
    name: (d.dietitian ?? d.nutritionist)?.name ?? null,
    startsAt: d.starts_at,
  };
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
