import { z } from "zod";

export type PatientComment = {
  id: string;
  author: string;
  text: string;
  createdAt: string;
};
export type ActivityEvent = {
  id: string;
  /** Registry key, see ACTIVITY_EVENT_KEYS; unknown types use the fallback text. */
  type: string;
  createdAt: string;
  params: Record<string, string | number>;
};
export type CommentsFeed = {
  comments: PatientComment[];
  activity: ActivityEvent[];
};

export const COMMENT_MAX_LENGTH = 2000;
export const commentInputSchema = z.object({
  text: z.string().trim().min(1).max(COMMENT_MAX_LENGTH),
});

/** Event type to label key; the key carries the placeholders (SHR-007 AC-11). */
export const ACTIVITY_EVENT_KEYS = {
  record_created: "PATIENT_ACTIVITY_EVENT_RECORD_CREATED",
  prescription_issued: "PATIENT_ACTIVITY_EVENT_PRESCRIPTION_ISSUED",
  consult_joined: "PATIENT_ACTIVITY_EVENT_CONSULT_JOINED",
  consult_attended: "PATIENT_ACTIVITY_EVENT_CONSULT_ATTENDED",
} as const;
