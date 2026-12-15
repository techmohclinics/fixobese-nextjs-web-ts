import { z } from "zod";

/**
 * Issue prescription (END-029 / END-019): what the browser may send, the ERP
 * body built from it, and the result. Patient, prescriber and clinic never come
 * from the browser; the patient is the route's path id.
 */
export const CHANGE_TYPES = [
  "Start",
  "Step-up",
  "Maintain",
  "Step-down",
  "Stop",
] as const;

const text = (max: number) => z.string().max(max).nullish();

export const issueRowSchema = z.object({
  medication: text(200),
  strength: text(60),
  dosageForm: text(200),
  dosage: text(200),
  duration: text(200),
  weeklyDay: text(20),
  whenToTake: text(40),
  changeType: z.enum(CHANGE_TYPES).nullish(),
  instructions: text(500),
  stopReason: text(60),
  stopReasonOther: text(140),
});

export const issueInputSchema = z.object({
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullish(),
  note: text(5000),
  /** Ticket from the attachment upload step. */
  attachment: text(4000),
  rows: z.array(issueRowSchema).max(30),
});

export type IssueInput = z.infer<typeof issueInputSchema>;

const orNull = <T>(value: T | null | undefined) => value ?? null;

export function toErpIssueBody(patient: string, input: IssueInput) {
  return {
    patient,
    start_date: orNull(input.startDate),
    note: orNull(input.note),
    attachment: orNull(input.attachment),
    rows: input.rows.map((row) => ({
      medication: orNull(row.medication),
      strength: orNull(row.strength),
      dosage_form: orNull(row.dosageForm),
      dosage: orNull(row.dosage),
      duration: orNull(row.duration),
      weekly_day: orNull(row.weeklyDay),
      when_to_take: orNull(row.whenToTake),
      change_type: orNull(row.changeType),
      instructions: orNull(row.instructions),
      stop_reason: orNull(row.stopReason),
      stop_reason_other: orNull(row.stopReasonOther),
    })),
  };
}

export const issueResultSchema = z.object({
  prescription: z.string(),
  rx_number: z.string(),
  issued_on: z.string(),
  pdf: z.object({ file: z.string(), file_name: z.string() }),
});

export type IssueResult = {
  id: string;
  rxNumber: string;
  issuedOn: string;
  fileName: string;
};

export function mapIssueResult(data: unknown): IssueResult {
  const r = issueResultSchema.parse(data);
  return {
    id: r.prescription,
    rxNumber: r.rx_number,
    issuedOn: r.issued_on,
    fileName: r.pdf.file_name,
  };
}

const ROW_FIELD: Record<string, string> = {
  dosage_form: "dosageForm",
  weekly_day: "weeklyDay",
  when_to_take: "whenToTake",
  change_type: "changeType",
  stop_reason: "stopReason",
  stop_reason_other: "stopReasonOther",
  start_date: "startDate",
};

/**
 * The ERP names a wrong field `lines.<i>.<field>` (rules) or `rows.<i>.<field>`
 * (input checks). Both become `rows.<i>.<camelField>` for the form; `lines` alone
 * (no medicine) stays `rows`.
 */
export function mapIssueFields(fields: Record<string, string>) {
  const out: Record<string, string> = {};
  for (const [key, message] of Object.entries(fields)) {
    const match = /^(?:lines|rows)\.(\d+)\.(.+)$/.exec(key);
    const mapped = match
      ? `rows.${match[1]}.${ROW_FIELD[match[2]] ?? match[2]}`
      : key === "lines"
        ? "rows"
        : (ROW_FIELD[key] ?? key);
    out[mapped] ??= message;
  }
  return out;
}

export const uploadTicketSchema = z.object({
  upload_url: z.string().url(),
  upload_expires_in: z.number(),
  method: z.string(),
  headers: z.record(z.string(), z.string()),
  ticket: z.string(),
  ticket_expires_in: z.number(),
});

export const attachmentInputSchema = z.object({
  fileName: z.string().min(1).max(140),
  size: z.number().int(),
});

/** ERP error code -> stable portal code the screen maps to a label (AC-2). */
export const ISSUE_ERROR_CODES: Record<
  string,
  { code: string; status: number }
> = {
  OUT_OF_SCOPE: { code: "not_found", status: 404 },
  IDEMPOTENCY_KEY_REUSED: { code: "idempotency_key_reused", status: 409 },
  REQUEST_IN_PROGRESS: { code: "request_in_progress", status: 409 },
  FORBIDDEN: { code: "not_a_doctor", status: 403 },
};
