/**
 * Clinic context for the Admin portal (ADM-006): the clinics linked to the staff record
 * (`me.clinics`). The selection is a screen filter only: it is sent as the `clinic`
 * argument where an endpoint takes one and never widens access; the server decides
 * scope on every call. (The Super-admin works in the ERP's own portal, not here.)
 */
export type ContextClinic = {
  id: string;
  name: string;
  isLive: boolean;
  /** The clinic's city (guide v4), for "Today at Surat"; absent from an older server. */
  city?: string;
};

/** The stored value that means "no clinic filter". */
export const ALL_CLINICS = "*";

/** Whether the selector offers "All my clinics". */
export const offersAll = (count: number) => count > 1;

/**
 * The selection to use: the stored one when it is still allowed, else the first linked
 * clinic. A stored id that is not in the list is dropped, so a stale clinic id is never
 * sent (AC-7).
 */
export function resolveSelection(
  stored: string | null,
  clinics: ContextClinic[],
) {
  if (clinics.length === 0) return ALL_CLINICS;
  if (stored === ALL_CLINICS && offersAll(clinics.length)) return ALL_CLINICS;
  if (stored && clinics.some((c) => c.id === stored)) return stored;
  return clinics[0].id;
}

/** The `clinic` argument for a request, or `null` for no filter. */
export const clinicFilter = (selection: string) =>
  selection === ALL_CLINICS ? null : selection;
