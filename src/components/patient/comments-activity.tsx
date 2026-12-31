"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { formatNotificationTime } from "@/lib/notifications";
import {
  COMMENT_MAX_LENGTH,
  formatAgo,
  type CommentsFeed,
  type PatientComment,
} from "@/lib/patient";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import Textarea from "@/components/ui/textarea";
import { SkeletonCard } from "@/components/ui/skeleton-variants";

type Props = {
  patientId: string;
  /** False for the Personal trainer: no input, existing comments read-only. */
  canComment?: boolean;
  now?: () => Date;
};

/**
 * Comments & Activity (SHR-007): newest-first comments with a comment box (the author
 * can delete their own for 15 minutes), and a read-only activity timeline whose sentences
 * come from the server. Left out when the user may not see comments (`comment.view`).
 */
export default function CommentsActivity({
  canComment = true,
  now = () => new Date(),
  patientId,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const [feed, setFeed] = useState<CommentsFeed | null>(null);
  const [hidden, setHidden] = useState(false);
  const [text, setText] = useState("");
  const [emptyError, setEmptyError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [pending, setPending] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [more, setMore] = useState<"comments" | "activity" | null>(null);
  const url = `/api/patients/${encodeURIComponent(patientId)}/comments`;

  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<CommentsFeed>(url);
      setFeed(data);
      setLoadError(false);
    } catch (failure) {
      // Not built on the ERP yet: leave the section out instead of showing an error.
      if ((failure as { code?: string }).code === "not_available")
        setHidden(true);
      else setLoadError(true);
    }
  }, [url]);

  /** The following page of one list (ERP cursor); rows already shown are not repeated. */
  async function loadMore(section: "comments" | "activity") {
    const before =
      section === "comments" ? feed?.commentsNext : feed?.activityNext;
    if (!before || more) return;
    setMore(section);
    setLoadError(false);
    try {
      const { data } = await apiRequest<CommentsFeed>(url, {
        params: { section, before },
      });
      setFeed((current) => {
        if (!current) return current;
        const ids = new Set(
          (section === "comments" ? current.comments : current.activity).map(
            (r) => r.id,
          ),
        );
        return section === "comments"
          ? {
              ...current,
              comments: [
                ...current.comments,
                ...data.comments.filter((c) => !ids.has(c.id)),
              ],
              commentsNext: data.commentsNext,
            }
          : {
              ...current,
              activity: [
                ...current.activity,
                ...data.activity.filter((e) => !ids.has(e.id)),
              ],
              activityNext: data.activityNext,
            };
      });
    } catch {
      setLoadError(true);
    } finally {
      setMore(null);
    }
  }

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  async function submit() {
    if (pending) return;
    if (!text.trim()) {
      setEmptyError(true);
      document.getElementById("patient-comment")?.focus();
      return;
    }
    setEmptyError(false);
    setSaveError(false);
    setPending(true);
    try {
      const { data } = await apiRequest<PatientComment>(url, {
        method: "POST",
        body: { text },
        headers: { "Idempotency-Key": crypto.randomUUID() },
      });
      setFeed((current) =>
        current
          ? { ...current, comments: [data, ...current.comments] }
          : current,
      );
      setText("");
    } catch {
      // Keep what was typed (AC-7).
      setSaveError(true);
    } finally {
      setPending(false);
    }
  }

  async function remove(commentId: string) {
    setDeleteError(false);
    const gone = () =>
      setFeed((current) =>
        current
          ? {
              ...current,
              comments: current.comments.filter((c) => c.id !== commentId),
            }
          : current,
      );
    try {
      await apiRequest(`${url}/delete`, {
        method: "POST",
        body: { comment: commentId },
      });
      gone();
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      // Already deleted somewhere else: it is gone either way.
      if (code === "not_found") gone();
      else setDeleteError(true);
    }
  }

  if (hidden) return null;
  if (!feed) {
    return loadError ? (
      <Card className="grid gap-2 p-4 md:col-span-2">
        <p className="text-sm text-destructive" role="alert">
          {getUiLabel("PATIENT_COMMENTS_LOAD_ERROR")}
        </p>
        <LabelButton
          className="w-fit"
          labelKey="COMMON_BUTTON_TRY_AGAIN"
          onClick={() => void load()}
          variant="outline"
        />
      </Card>
    ) : (
      <SkeletonCard className="md:col-span-2" lines={4} />
    );
  }
  const today = now();
  return (
    <Card className="grid gap-4 p-4 md:col-span-2">
      <h2 className="text-base font-semibold">
        {getUiLabel("PATIENT_COMMENTS_TITLE")}
      </h2>
      {canComment ? (
        <div className="grid gap-2">
          <label className="text-sm font-medium" htmlFor="patient-comment">
            {getUiLabel("PATIENT_COMMENTS_INPUT_LABEL")}
          </label>
          <Textarea
            aria-describedby={
              emptyError || saveError ? "patient-comment-error" : undefined
            }
            aria-invalid={emptyError || undefined}
            id="patient-comment"
            maxLength={COMMENT_MAX_LENGTH}
            onChange={(event) => setText(event.target.value)}
            placeholder={getUiLabel("PATIENT_COMMENTS_INPUT_PLACEHOLDER")}
            value={text}
          />
          {emptyError || saveError ? (
            <p
              className="text-sm text-destructive"
              id="patient-comment-error"
              role="alert"
            >
              {getUiLabel(
                emptyError
                  ? "PATIENT_COMMENTS_EMPTY_ERROR"
                  : "PATIENT_COMMENTS_SAVE_ERROR",
              )}
            </p>
          ) : null}
          <LabelButton
            className="w-fit"
            disabled={pending}
            labelKey="PATIENT_COMMENTS_SUBMIT_BUTTON"
            onClick={() => void submit()}
          />
        </div>
      ) : null}
      {feed.comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {getUiLabel("PATIENT_COMMENTS_LIST_EMPTY")}
        </p>
      ) : (
        <ul aria-live="polite" className="grid gap-3" role="list">
          {feed.comments.map((comment) => (
            <li className="grid gap-0.5 text-sm" key={comment.id}>
              <span className="text-xs text-muted-foreground">
                {getUiLabel("PATIENT_COMMENTS_ENTRY_LABEL", {
                  author: comment.author,
                  time: formatNotificationTime(comment.createdAt, today),
                })}
              </span>
              <span className="whitespace-pre-wrap">{comment.text}</span>
              {comment.canDelete &&
              (!comment.deletableUntil ||
                new Date(comment.deletableUntil) > today) ? (
                <button
                  className="w-fit text-xs text-destructive hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  onClick={() => void remove(comment.id)}
                  type="button"
                >
                  {getUiLabel("PATIENT_COMMENTS_DELETE_BUTTON")}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {feed.commentsNext ? (
        <LabelButton
          className="w-fit"
          disabled={more !== null}
          labelKey="COMMON_ACTIVITY_LOAD_MORE"
          onClick={() => void loadMore("comments")}
          variant="outline"
        />
      ) : null}
      {deleteError ? (
        <p className="text-sm text-destructive" role="alert">
          {getUiLabel("PATIENT_COMMENTS_DELETE_ERROR")}
        </p>
      ) : null}
      <section aria-labelledby="patient-activity" className="grid gap-2">
        <h3 className="text-sm font-semibold" id="patient-activity">
          {getUiLabel("PATIENT_ACTIVITY_TITLE")}
        </h3>
        {feed.activity.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {getUiLabel("PATIENT_ACTIVITY_EMPTY")}
          </p>
        ) : (
          <ul className="grid gap-1 text-sm" role="list">
            {[...feed.activity]
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .map((event) => (
                <li key={event.id}>
                  {getUiLabel("PATIENT_ACTIVITY_ENTRY_LABEL", {
                    event: `${event.who}: ${event.text}`,
                    when: formatAgo(event.createdAt, today, getUiLabel),
                  })}
                </li>
              ))}
          </ul>
        )}
        {feed.activityNext ? (
          <LabelButton
            className="w-fit"
            disabled={more !== null}
            labelKey="COMMON_ACTIVITY_LOAD_MORE"
            onClick={() => void loadMore("activity")}
            variant="outline"
          />
        ) : null}
      </section>
      {loadError ? (
        <p className="text-sm text-destructive" role="alert">
          {getUiLabel("PATIENT_COMMENTS_LOAD_ERROR")}
        </p>
      ) : null}
    </Card>
  );
}
