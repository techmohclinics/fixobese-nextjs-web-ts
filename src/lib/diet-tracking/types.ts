import { z } from "zod";

/** The three review periods the ERP accepts (`days`). The period ends yesterday. */
export const PERIODS = [7, 15, 30] as const;
export type Period = (typeof PERIODS)[number];
export const DEFAULT_PERIOD: Period = 15;

const int = z.number().int();

const erpSummary = z.object({
  days: int,
  start: z.string(),
  end: z.string(),
  page: int,
  page_size: int,
  total: int.nonnegative(),
  patients: z.array(
    z.object({
      patient: z.string(),
      patient_name: z.string(),
      days_logged: int,
      period_days: int,
      avg_calories: int.nullable(),
      target_calories: int.nullable(),
      on_target: int,
      over: int,
      photo_logs: int,
      from_plan: z.object({ logged: int, planned: int }).nullable(),
      status: z.string(),
    }),
  ),
});

export type LoggingStatus = "COMMITTED" | "PARTLY" | "NOT_LOGGING";

export type SummaryRow = {
  patientId: string;
  patientName: string;
  daysLogged: number;
  periodDays: number;
  avgCalories: number | null;
  targetCalories: number | null;
  onTarget: number;
  over: number;
  photoLogs: number;
  fromPlan: { logged: number; planned: number } | null;
  status: LoggingStatus;
};

export type Summary = {
  days: number;
  start: string;
  end: string;
  page: number;
  pageSize: number;
  total: number;
  rows: SummaryRow[];
};

/** ERP wording to our status code; an unknown word counts as Not logging. */
export function statusOf(value: string): LoggingStatus {
  const v = value.trim().toLowerCase();
  if (v === "committed") return "COMMITTED";
  if (v === "partly logging") return "PARTLY";
  return "NOT_LOGGING";
}

export function mapSummary(input: unknown): Summary {
  const d = erpSummary.parse(input);
  return {
    days: d.days,
    start: d.start,
    end: d.end,
    page: d.page,
    pageSize: d.page_size,
    total: d.total,
    rows: d.patients.map((p) => ({
      patientId: p.patient,
      patientName: p.patient_name,
      daysLogged: p.days_logged,
      periodDays: p.period_days,
      avgCalories: p.avg_calories,
      targetCalories: p.target_calories,
      onTarget: p.on_target,
      over: p.over,
      photoLogs: p.photo_logs,
      fromPlan: p.from_plan,
      status: statusOf(p.status),
    })),
  };
}

const num = z.number().nullable();
const values = z.object({
  calories: num,
  protein: num,
  carbs: num,
  fat: num,
  fibre: num,
});
const average = z.object({ average: num, target: num });

const erpReview = z.object({
  patient: z.string(),
  patient_name: z.string(),
  start: z.string(),
  end: z.string(),
  days: int,
  set_by_name: z.string().nullable(),
  days_logged: int,
  photo_logs: int,
  status: z.string(),
  tiles: z.object({
    avg_calories: int.nullable(),
    target_calories: int.nullable(),
    avg_protein: int.nullable(),
    target_protein: int.nullable(),
    on_target: int,
    over: int,
  }),
  averages: z.object({
    calories: average,
    protein: average,
    carbs: average,
    fat: average,
    fibre: average,
  }),
  series: z.array(
    z.object({
      date: z.string(),
      entries: int,
      photos: int,
      calories: num,
      protein: num,
      carbs: num,
      fat: num,
      fibre: num,
      targets: values,
      verdict: z.string(),
      over_by: int.nullable(),
    }),
  ),
  daily: z.array(
    z.object({
      date: z.string(),
      entries: int,
      photos: int,
      calories: num,
      protein: num,
      carbs: num,
      fat: num,
      fibre: num,
      targets: values,
      verdict: z.string(),
      over_by: int.nullable(),
    }),
  ),
});

export type Verdict = "ON_TARGET" | "OVER" | "UNDER" | "NO_LOG" | "NO_TARGET";
export type Nutrient = "calories" | "protein" | "carbs" | "fat" | "fibre";
export const NUTRIENTS: Nutrient[] = [
  "calories",
  "protein",
  "carbs",
  "fat",
  "fibre",
];

export type DayPoint = {
  date: string;
  entries: number;
  photos: number;
  values: Record<Nutrient, number | null>;
  targets: Record<Nutrient, number | null>;
  verdict: Verdict;
  overBy: number | null;
};

export type Review = {
  patientId: string;
  patientName: string;
  start: string;
  end: string;
  days: number;
  setByName: string | null;
  daysLogged: number;
  photoLogs: number;
  status: LoggingStatus;
  tiles: {
    avgCalories: number | null;
    targetCalories: number | null;
    avgProtein: number | null;
    targetProtein: number | null;
    onTarget: number;
    over: number;
  };
  averages: Record<Nutrient, { average: number | null; target: number | null }>;
  /** Oldest first, for the charts. */
  series: DayPoint[];
  /** Newest first, for the table. */
  daily: DayPoint[];
};

const VERDICTS: Record<string, Verdict> = {
  on_target: "ON_TARGET",
  over: "OVER",
  under: "UNDER",
  no_log: "NO_LOG",
  no_target: "NO_TARGET",
};

type ErpPoint = z.infer<typeof erpReview>["series"][number];
const point = (p: ErpPoint): DayPoint => ({
  date: p.date,
  entries: p.entries,
  photos: p.photos,
  values: {
    calories: p.calories,
    protein: p.protein,
    carbs: p.carbs,
    fat: p.fat,
    fibre: p.fibre,
  },
  targets: {
    calories: p.targets.calories,
    protein: p.targets.protein,
    carbs: p.targets.carbs,
    fat: p.targets.fat,
    fibre: p.targets.fibre,
  },
  verdict: VERDICTS[p.verdict] ?? "NO_LOG",
  overBy: p.over_by,
});

export function mapReview(input: unknown): Review {
  const d = erpReview.parse(input);
  return {
    patientId: d.patient,
    patientName: d.patient_name,
    start: d.start,
    end: d.end,
    days: d.days,
    setByName: d.set_by_name,
    daysLogged: d.days_logged,
    photoLogs: d.photo_logs,
    status: statusOf(d.status),
    tiles: {
      avgCalories: d.tiles.avg_calories,
      targetCalories: d.tiles.target_calories,
      avgProtein: d.tiles.avg_protein,
      targetProtein: d.tiles.target_protein,
      onTarget: d.tiles.on_target,
      over: d.tiles.over,
    },
    averages: d.averages,
    series: d.series.map(point),
    daily: d.daily.map(point),
  };
}
