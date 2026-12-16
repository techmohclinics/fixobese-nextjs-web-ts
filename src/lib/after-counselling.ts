import { z } from "zod";

export const AFTER_PAGE_SIZE = 20;

export type AfterCounsellingRow = {
  patient: string;
  name: string | null;
  clinic: string;
  sessionAt: string;
  booked: boolean;
};
export type AfterCounselling = {
  rows: AfterCounsellingRow[];
  total: number;
  page: number;
};

/** `portal.scheduling.after_counselling`: completed session, no completed doctor or dietitian visit yet. */
export const mapAfterCounselling = (data: unknown): AfterCounselling => {
  const d = z
    .object({
      items: z.array(
        z.object({
          patient: z.string(),
          name: z.string().nullable(),
          clinic: z.string(),
          session_at: z.string(),
          appointments_booked: z.boolean(),
        }),
      ),
      total: z.number(),
      page: z.number(),
    })
    .parse(data);
  return {
    rows: d.items.map((i) => ({
      patient: i.patient,
      name: i.name,
      clinic: i.clinic,
      sessionAt: i.session_at,
      booked: i.appointments_booked,
    })),
    total: d.total,
    page: d.page,
  };
};
