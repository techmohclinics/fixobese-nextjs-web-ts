import { z } from "zod";

export const TILE_SERVICES = [
  "endocrinologist",
  "nutritionist",
  "gym_trainer",
  "endocrinologist_nutritionist",
] as const;
export type TileService = (typeof TILE_SERVICES)[number];

const tile = z.object({
  service: z.enum(TILE_SERVICES),
  included: z.boolean().nullable(),
  left: z.number().nullable(),
  total: z.number().nullable(),
  trial: z.boolean(),
  enabled: z.boolean(),
  reason: z.string().nullable(),
  action: z.string(),
  with_nutritionist: z.boolean(),
});
const answer = z.object({
  package: z
    .object({
      name: z.string(),
      state: z.string(),
      ended: z.boolean(),
    })
    .nullable(),
  tiles: z.array(tile),
});

export type TileReason = "ended" | "not_included" | "no_visits";
export type PackageTile = {
  service: TileService;
  /** Counts the ERP gives for "what a booking would use now"; null with no package. */
  left: number | null;
  total: number | null;
  /** The figure is the free trial, not sessions. */
  trial: boolean;
  enabled: boolean;
  reason: TileReason | null;
  /** `open_gym_coaches` for the personal trainer tile: it goes to the trainers screen instead of booking. */
  opensTrainers: boolean;
  /** The visit is booked together with the dietitian right after the doctor. */
  withDietitian: boolean;
};
export type PackageTiles = {
  packageName: string | null;
  ended: boolean;
  tiles: PackageTile[];
};

const reasonOf = (text: string | null): TileReason | null =>
  !text
    ? null
    : /ended/i.test(text)
      ? "ended"
      : /not in this package/i.test(text)
        ? "not_included"
        : "no_visits";

/** `portal.scheduling.package_tiles`: a forecast only; `book` still decides (NO_VISITS_LEFT, PAIR_REQUIRED). */
export const mapPackageTiles = (data: unknown): PackageTiles => {
  const d = answer.parse(data);
  return {
    packageName: d.package?.name ?? null,
    ended: d.package?.ended ?? false,
    tiles: d.tiles.map((t) => ({
      service: t.service,
      left: t.left,
      total: t.total,
      trial: t.trial,
      enabled: t.enabled,
      reason: reasonOf(t.reason),
      opensTrainers: t.action === "open_gym_coaches",
      withDietitian: t.with_nutritionist,
    })),
  };
};
