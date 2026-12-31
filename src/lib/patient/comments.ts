import { z } from "zod";

export type PatientComment = {
  id: string;
  author: string;
  text: string;
  createdAt: string;
  /** True only for the signed-in user's own comment within 15 minutes of writing it. */
  canDelete: boolean;
  /** UTC time after which the author can no longer delete it; null on other people's comments. */
  deletableUntil: string | null;
};
/** One sentence of the change history, written by the server (the list of events grows, so none is hard-coded). */
export type ActivityEvent = {
  id: string;
  /** The staff member's name, "Patient" or "System". */
  who: string;
  text: string;
  createdAt: string;
};
export type CommentsFeed = {
  comments: PatientComment[];
  activity: ActivityEvent[];
  /** Opaque cursor for the next page of each list; null on the last page. */
  commentsNext: string | null;
  activityNext: string | null;
};

/** The ERP allows 2000 characters after trimming. */
export const COMMENT_MAX_LENGTH = 2000;
export const commentInputSchema = z.object({
  text: z.string().trim().min(1).max(COMMENT_MAX_LENGTH),
});
