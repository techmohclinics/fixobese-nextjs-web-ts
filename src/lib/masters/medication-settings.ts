import { z } from "zod";

export const FINISHED_FOR = [
  "3 months",
  "6 months",
  "12 months",
  "All",
] as const;
export type FinishedFor = (typeof FINISHED_FOR)[number];

const settings = z.object({
  next_dose_card: z.boolean(),
  dose_change_notice: z.boolean(),
  ending_soon_days: z.number().int().min(1).max(30),
  show_finished_for: z.enum(FINISHED_FOR),
});
export type MedicationSettings = {
  nextDoseCard: boolean;
  doseChangeNotice: boolean;
  endingSoonDays: number;
  showFinishedFor: FinishedFor;
};
/** `portal.medication_settings.medication_settings` (guide v5, W13): read only, the same for every clinic. */
export const mapMedicationSettings = (data: unknown): MedicationSettings => {
  const s = settings.parse(data);
  return {
    nextDoseCard: s.next_dose_card,
    doseChangeNotice: s.dose_change_notice,
    endingSoonDays: s.ending_soon_days,
    showFinishedFor: s.show_finished_for,
  };
};
