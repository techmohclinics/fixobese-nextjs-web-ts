import { z } from "zod";

const slot = z.object({
  slot: z.string(),
  from_time: z.string(),
  to_time: z.string(),
  meal: z.string(),
  display_order: z.number(),
});
export type MedicineSlot = {
  id: string;
  name: string;
  from: string;
  to: string;
  meal: string;
  order: number;
};
/** `portal.medicine_slots.slots`: read only, the same for every clinic, already in order. */
export const mapMedicineSlots = (data: unknown): MedicineSlot[] =>
  z
    .object({ slots: z.array(slot) })
    .parse(data)
    .slots.map((s) => ({
      id: s.slot,
      name: s.slot,
      from: s.from_time,
      to: s.to_time,
      meal: s.meal,
      order: s.display_order,
    }));
