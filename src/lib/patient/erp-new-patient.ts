import { z } from "zod";

const optional = (max: number) =>
  z
    .string()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null));

/** What the browser sends to `POST /api/patients` (ADM-013). The clinic is the user's pick; the server re-checks it. */
export const newPatientInputSchema = z.object({
  firstName: z.string().trim().min(1).max(50),
  middleName: optional(50),
  lastName: z.string().trim().min(1).max(50),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(["Male", "Female"]),
  mobile: z.string().regex(/^\d{10}$/),
  email: optional(140),
  clinic: z.string().min(1).max(140),
  bloodGroup: z
    .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
    .nullable()
    .optional(),
  uid: optional(140),
  reportPreference: z.enum(["App", "Email", "Print"]).nullable().optional(),
  alternatePhone: optional(20),
  referredBy: optional(140),
  notes: optional(5000),
  medication: optional(5000),
  medicalHistory: optional(5000),
  surgicalHistory: optional(5000),
  familyHistory: optional(5000),
  allergyHistory: optional(5000),
  occupation: optional(140),
  activityLevel: optional(140),
  whatsapp: z.boolean(),
  sendAppLink: z.boolean(),
});
export type NewPatientInput = z.infer<typeof newPatientInputSchema>;

/** The ERP body of `portal.patient.create`. The link is only ever asked for with consent. */
export function toErpNewPatient(input: NewPatientInput) {
  return {
    first_name: input.firstName,
    middle_name: input.middleName,
    last_name: input.lastName,
    date_of_birth: input.dateOfBirth,
    gender: input.gender,
    mobile: input.mobile,
    email: input.email,
    clinic: input.clinic,
    blood_group: input.bloodGroup ?? null,
    uid: input.uid,
    report_preference: input.reportPreference ?? null,
    alternate_phone: input.alternatePhone,
    referred_by: input.referredBy,
    notes: input.notes,
    medication: input.medication,
    medical_history: input.medicalHistory,
    surgical_history: input.surgicalHistory,
    family_history: input.familyHistory,
    allergy_history: input.allergyHistory,
    occupation: input.occupation,
    activity_level: input.activityLevel,
    whatsapp: input.whatsapp,
    send_app_link: input.whatsapp && input.sendAppLink,
  };
}

const erpCreated = z.object({
  id: z.string(),
  full_name: z.string(),
  mobile: z.string(),
  clinic: z.string(),
  is_active: z.boolean(),
  onboarding_status: z.string(),
  app_link_requested: z.boolean(),
});

export type CreatedPatient = {
  id: string;
  name: string;
  mobile: string;
  active: boolean;
  onboardingStatus: string;
  appLinkRequested: boolean;
};

export function mapCreatedPatient(data: unknown): CreatedPatient {
  const c = erpCreated.parse(data);
  return {
    id: c.id,
    name: c.full_name,
    mobile: c.mobile,
    active: c.is_active,
    onboardingStatus: c.onboarding_status,
    appLinkRequested: c.app_link_requested,
  };
}
