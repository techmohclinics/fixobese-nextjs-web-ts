/** Server-provided activity entry shown in the Comments / Activity panel. */
export type ActivityEvent = {
  id: string;
  actor: string;
  /** Role label already resolved by the caller (for example "Dietitian"). */
  role: string;
  /** Action text produced from a label key by the owning portal task. */
  text: string;
  /** UTC ISO timestamp. */
  timestamp: string;
  href?: string;
};

/** One entry per id (first wins), newest first, ties broken by id for a stable order. */
export function mergeActivity(events: ActivityEvent[]) {
  const unique = new Map<string, ActivityEvent>();
  for (const event of events)
    if (!unique.has(event.id)) unique.set(event.id, event);
  return [...unique.values()].sort(
    (a, b) =>
      b.timestamp.localeCompare(a.timestamp) || a.id.localeCompare(b.id),
  );
}
