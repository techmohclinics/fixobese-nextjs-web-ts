import { z } from "zod";

/** The ERP's names for who can be referred to; the screen says "Personal trainer". */
export const REFERRALS = ["dietitian", "trainer"] as const;
export type Referral = (typeof REFERRALS)[number];
const ERP_NAME: Record<Referral, string> = {
  dietitian: "Dietitian",
  trainer: "Gym coach",
};
const fromErp = (names: string[]) =>
  REFERRALS.filter((r) => names.includes(ERP_NAME[r]));

const card = z.object({
  patient: z.string(),
  patient_name: z.string().nullable(),
  score: z.number().nullable(),
  band: z.string().nullable(),
  onboarding: z.object({ status: z.string(), sections_done: z.number() }),
  top_domains: z.array(
    z.object({ number: z.number(), label: z.string(), percent: z.number() }),
  ),
  refer_to: z.array(z.string()),
});
export type ReferralCard = {
  patientId: string;
  patientName: string;
  score: number | null;
  band: string | null;
  onboarding: { status: string; sectionsDone: number };
  domains: { number: number; label: string; percent: number }[];
  referTo: Referral[];
};
export type ReferralCards = {
  cards: ReferralCard[];
  total: number;
  page: number;
  pageSize: number;
};

export const mapReferralCards = (data: unknown): ReferralCards => {
  const d = z
    .object({
      cards: z.array(card),
      total: z.number(),
      page: z.number(),
      page_size: z.number(),
    })
    .parse(data);
  return {
    total: d.total,
    page: d.page,
    pageSize: d.page_size,
    cards: d.cards.map((c) => ({
      patientId: c.patient,
      patientName: c.patient_name ?? c.patient,
      score: c.score,
      band: c.band,
      onboarding: {
        status: c.onboarding.status,
        sectionsDone: c.onboarding.sections_done,
      },
      domains: c.top_domains,
      referTo: fromErp(c.refer_to),
    })),
  };
};

export type SavedReferral = {
  patientId: string;
  referTo: Referral[];
  referredAt: string | null;
  referredBy: string | null;
};
export const mapSavedReferral = (data: unknown): SavedReferral => {
  const d = z
    .object({
      patient: z.string(),
      refer_to: z.array(z.string()),
      referred_at: z.string().nullable(),
      referred_by_name: z.string().nullable(),
    })
    .parse(data);
  return {
    patientId: d.patient,
    referTo: fromErp(d.refer_to),
    referredAt: d.referred_at,
    referredBy: d.referred_by_name,
  };
};

export const saveInput = z.object({
  patient: z.string().min(1).max(140),
  referTo: z.array(z.enum(REFERRALS)).max(2),
});
export const toSaveBody = (i: z.infer<typeof saveInput>) => ({
  patient: i.patient,
  refer_to: [...new Set(i.referTo)].map((r) => ERP_NAME[r]),
});
