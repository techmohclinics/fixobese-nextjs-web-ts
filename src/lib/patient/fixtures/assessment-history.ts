import type { AssessmentHistoryEntry } from "../erp-overview";

/**
 * DUMMY DATA. The ERP has no score-history endpoint yet (SHR-004). This is shown
 * only when the server runs with DEMO_ASSESSMENT_HISTORY=true, so the card can be
 * built and reviewed. Never enable it in production; remove once the ERP delivers.
 */
export const DEMO_ASSESSMENT_HISTORY: AssessmentHistoryEntry[] = [
  { at: "2026-07-14T05:00:00.000Z", points: 44, max: 77 },
  { at: "2026-10-14T05:00:00.000Z", points: 38, max: 77 },
  { at: "2027-01-14T05:00:00.000Z", points: 38, max: 77 },
];
export const DEMO_NEXT_RETAKE = "2027-04-14T05:00:00.000Z";
