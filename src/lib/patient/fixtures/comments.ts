import type { CommentsFeed, PatientComment } from "../comments";

/**
 * DUMMY DATA. The ERP has no comments or activity endpoints yet (B33/B34 are not
 * built). Served only when the server runs with DEMO_COMMENTS=true; comments are kept
 * in server memory and vanish on restart. Remove when the ERP delivers.
 */
const store = new Map<string, PatientComment[]>();

const baseFeed = (): CommentsFeed => ({
  comments: [
    {
      id: "demo-c1",
      author: "Dr Rao",
      text: "Review labs at the next visit.",
      createdAt: "2026-12-10T09:30:00.000Z",
    },
  ],
  activity: [
    {
      id: "demo-a2",
      type: "prescription_issued",
      createdAt: "2026-12-09T08:00:00.000Z",
      params: { patient: "the patient", medicines: "Metformin 500 mg" },
    },
    {
      id: "demo-a1",
      type: "record_created",
      createdAt: "2026-11-24T08:00:00.000Z",
      params: {},
    },
  ],
});

export function demoFeed(patient: string): CommentsFeed {
  const base = baseFeed();
  const added = store.get(patient) ?? [];
  return {
    comments: [...added, ...base.comments].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    ),
    activity: base.activity,
  };
}

export function demoAddComment(patient: string, author: string, text: string) {
  const comment: PatientComment = {
    id: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    author,
    text,
    createdAt: new Date().toISOString(),
  };
  store.set(patient, [comment, ...(store.get(patient) ?? [])]);
  return comment;
}
