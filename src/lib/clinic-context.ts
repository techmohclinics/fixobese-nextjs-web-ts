/**
 * Clinic context for the Admin portal (ADM-006). The selection is a screen filter
 * only: it is sent as the `clinic` argument where an endpoint takes one and never
 * widens access; the server decides scope on every call.
 */
export type ContextClinic = { id: string; name: string; isLive: boolean };
/** `mine`: the clinics linked to the staff record (Admin). `all`: every clinic (Super-admin). */
export type ClinicScopeKind = "mine" | "all";

/** The stored value that means "no clinic filter". */
export const ALL_CLINICS = "*";

/** Whether the selector offers "All clinics" / "All my clinics". */
export const offersAll = (kind: ClinicScopeKind, count: number) =>
  kind === "all" || count > 1;

/**
 * The selection to use: the stored one when it is still allowed, else the default
 * (first linked clinic for an Admin, all clinics for a Super-admin). A stored id that
 * is not in the list is dropped, so a stale clinic id is never sent (AC-7).
 */
export function resolveSelection(
  stored: string | null,
  clinics: ContextClinic[],
  kind: ClinicScopeKind,
) {
  if (clinics.length === 0) return ALL_CLINICS;
  if (stored === ALL_CLINICS && offersAll(kind, clinics.length))
    return ALL_CLINICS;
  if (stored && clinics.some((c) => c.id === stored)) return stored;
  return kind === "all" ? ALL_CLINICS : clinics[0].id;
}

/** The `clinic` argument for a request, or `null` for no filter. */
export const clinicFilter = (selection: string) =>
  selection === ALL_CLINICS ? null : selection;
