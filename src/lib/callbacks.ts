import { z } from "zod";

export const CALLBACK_STATUSES = [
  "New",
  "Called",
  "Call later",
  "Not reachable",
  "Session booked",
  "Closed",
] as const;
export type CallbackStatus = (typeof CALLBACK_STATUSES)[number];
export const OPEN_STATUSES: readonly string[] = [
  "New",
  "Called",
  "Call later",
  "Not reachable",
];
export const CALLBACK_SOURCES = ["WhatsApp", "Phone call"] as const;
export const HELP_WITH = [
  "Weight loss",
  "Diabetes / metabolic",
  "PCOS / hormones",
  "Not sure yet",
] as const;
export const BEST_TIMES = ["Morning", "Afternoon", "Evening"] as const;
/** The em dash (U+2014) in the first two must match the ERP exactly. */
export const CALL_OUTCOMES = [
  "Reached — booking the session",
  "No answer — try again",
  "Asked to call later",
  "Not interested",
] as const;

const callback = z.object({
  id: z.string(),
  patient: z.string().nullable(),
  name: z.string(),
  mobile: z.string(),
  clinic: z.string(),
  help_with: z.string().nullable(),
  best_time: z.string().nullable(),
  note: z.string().nullable(),
  source: z.string(),
  status: z.string(),
  booked_visit: z.string().nullable(),
  calls: z.number(),
  received_at: z.string(),
});
const detail = callback.extend({
  call_log: z.array(
    z.object({
      called_at: z.string(),
      called_by: z.string(),
      outcome: z.string(),
      note: z.string().nullable(),
    }),
  ),
});
const list = z.object({
  items: z.array(callback),
  new: z.number(),
  page: z.number(),
  page_size: z.number(),
});

export type Callback = {
  id: string;
  name: string;
  mobile: string;
  clinic: string;
  helpWith: string | null;
  bestTime: string | null;
  note: string | null;
  source: string;
  status: string;
  calls: number;
  receivedAt: string;
};
export type CallbackDetail = Callback & {
  /** `calledBy` is the staff e-mail; the screen shows "Staff" (open question 21). */
  callLog: { calledAt: string; outcome: string; note: string | null }[];
};
export type CallbackList = {
  items: Callback[];
  newCount: number;
  page: number;
  pageSize: number;
};

const mapOne = (c: z.infer<typeof callback>): Callback => ({
  id: c.id,
  name: c.name,
  mobile: c.mobile,
  clinic: c.clinic,
  helpWith: c.help_with,
  bestTime: c.best_time,
  note: c.note,
  source: c.source,
  status: c.status,
  calls: c.calls,
  receivedAt: c.received_at,
});
export const mapCallbacks = (data: unknown): CallbackList => {
  const d = list.parse(data);
  return {
    items: d.items.map(mapOne),
    newCount: d.new,
    page: d.page,
    pageSize: d.page_size,
  };
};
export const mapCallback = (data: unknown): Callback =>
  mapOne(callback.parse(data));
export const mapCallbackDetail = (data: unknown): CallbackDetail => {
  const d = detail.parse(data);
  return {
    ...mapOne(d),
    callLog: d.call_log.map((l) => ({
      calledAt: l.called_at,
      outcome: l.outcome,
      note: l.note,
    })),
  };
};

export const isMobile = (v: string) => /^[6-9]\d{9}$/.test(v.trim());
export const isPersonName = (v: string) => {
  const t = v.trim();
  return t.length >= 1 && t.length <= 50 && /^[\p{L} .'-]+$/u.test(t);
};
