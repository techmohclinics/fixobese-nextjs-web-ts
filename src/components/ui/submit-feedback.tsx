"use client";

import LabelButton from "@/components/ui/label-button";
import useUiLabels from "@/hooks/use-ui-label";
import type useSafeSubmit from "@/hooks/use-safe-submit";

type Props = {
  submit: ReturnType<typeof useSafeSubmit<never, unknown>>;
  /** Conflict: load the latest record (the user's edits stay until they choose it). */
  onReload?: () => void;
};

/** Offline banner, error text and the recovery action for a `useSafeSubmit` form. */
export default function SubmitFeedback({ submit, onReload }: Props) {
  const { getUiLabel } = useUiLabels();
  const { failure, online } = submit;
  return (
    <div className="grid gap-3" data-testid="submit-feedback">
      {!online ? (
        <p
          className="rounded-lg bg-warning-soft p-3 text-sm text-warning"
          role="status"
        >
          {getUiLabel("ERR_OFFLINE_BANNER")}
        </p>
      ) : null}
      {failure ? (
        <div
          className="grid gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          <p>
            {getUiLabel(
              failure.labelKey as never,
              (failure.params ?? {}) as never,
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            {failure.canRetry ? (
              <LabelButton
                labelKey="COMMON_BUTTON_TRY_AGAIN"
                onClick={() => void submit.retry()}
                size="sm"
                type="button"
                variant="outline"
              />
            ) : null}
            {failure.commitUnknown ? (
              <LabelButton
                labelKey="ERR_CHECK_STATUS_BUTTON"
                onClick={() => void submit.checkStatus()}
                size="sm"
                type="button"
                variant="outline"
              />
            ) : null}
            {failure.conflict && onReload ? (
              <LabelButton
                labelKey="ERR_CONFLICT_RELOAD_BUTTON"
                onClick={onReload}
                size="sm"
                type="button"
                variant="outline"
              />
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
