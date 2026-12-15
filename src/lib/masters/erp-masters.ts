import { z } from "zod";

/**
 * Masters the Endocrinologist edits (END-002). Each entry names its ERP methods
 * and how a list row maps to `{ id, name, modified, updated }`. Add the next
 * master here, then give it a descriptor in `master-list-screen`.
 */
export type MasterConfig = {
  list: string;
  listKey: string;
  save: string;
  remove: string;
  /** The ERP field that holds the record's name. */
  nameField: string;
};

export const MASTERS = {
  "dosage-forms": {
    list: "portal.masters.dosage_forms",
    listKey: "dosage_forms",
    save: "portal.masters.save_dosage_form",
    remove: "portal.masters.delete_dosage_form",
    nameField: "dosage_form",
  },
} as const satisfies Record<string, MasterConfig>;

export type MasterSlug = keyof typeof MASTERS;
export const isMasterSlug = (value: string): value is MasterSlug =>
  Object.hasOwn(MASTERS, value);

export type MasterRow = {
  id: string;
  name: string;
  /** Sent back unchanged to edit or delete (stale value gives a conflict). */
  modified: string;
  updated: string;
};

export const saveInputSchema = z.object({
  id: z.string().min(1).max(140).nullish(),
  modified: z.string().max(40).nullish(),
  name: z.string().trim().min(1).max(140),
});
export const deleteInputSchema = z.object({
  id: z.string().min(1).max(140),
  modified: z.string().max(40).nullish(),
});

const rowSchema = z.object({
  id: z.string(),
  modified: z.string(),
  updated: z.string(),
});

export function mapMasterRows(
  config: MasterConfig,
  data: unknown,
): MasterRow[] {
  const list = z
    .object({ [config.listKey]: z.array(z.record(z.string(), z.unknown())) })
    .parse(data)[config.listKey];
  return list.map((raw) => {
    const row = rowSchema.parse(raw);
    return {
      id: row.id,
      name: z.string().parse(raw[config.nameField]),
      modified: row.modified,
      updated: row.updated,
    };
  });
}

export function mapMasterRow(config: MasterConfig, raw: unknown): MasterRow {
  return mapMasterRows(config, { [config.listKey]: [raw] })[0];
}

export function toSaveBody(
  config: MasterConfig,
  input: z.infer<typeof saveInputSchema>,
) {
  return {
    ...(input.id ? { id: input.id, modified: input.modified ?? null } : {}),
    [config.nameField]: input.name,
  };
}
