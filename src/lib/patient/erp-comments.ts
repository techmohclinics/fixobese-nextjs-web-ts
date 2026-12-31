import { z } from "zod";
import type {
  ActivityEvent,
  CommentsFeed,
  PatientComment,
} from "@/lib/patient/comments";

const erpComment = z.object({
  id: z.string(),
  author_name: z.string(),
  text: z.string(),
  created_at: z.string(),
  can_delete: z.boolean(),
  deletable_until: z.string().nullable(),
});
const erpComments = z.object({
  comments: z.array(erpComment),
  next: z.string().nullish(),
});
const erpActivity = z.object({
  next: z.string().nullish(),
  entries: z.array(
    z.object({
      id: z.string(),
      at: z.string(),
      who: z.string(),
      text: z.string(),
    }),
  ),
});

const toComment = (c: z.infer<typeof erpComment>): PatientComment => ({
  id: c.id,
  author: c.author_name,
  text: c.text,
  createdAt: c.created_at,
  canDelete: c.can_delete,
  deletableUntil: c.deletable_until,
});

/** `portal.patient.comments` + `portal.patient.activity`: one page of each, newest first, with the cursors for the next. */
export function mapFeed(comments: unknown, activity: unknown): CommentsFeed {
  const c = erpComments.parse(comments);
  const a = erpActivity.parse(activity);
  return {
    comments: c.comments.map(toComment),
    activity: a.entries.map((e): ActivityEvent => ({
      id: e.id,
      who: e.who,
      text: e.text,
      createdAt: e.at,
    })),
    commentsNext: c.next ?? null,
    activityNext: a.next ?? null,
  };
}

/** `portal.patient.add_comment`: the new comment as the thread shows it. */
export const mapAddedComment = (data: unknown): PatientComment =>
  toComment(z.object({ comment: erpComment }).parse(data).comment);
