"use client";

import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import useUiLabels from "@/hooks/use-ui-label";

/** "Discard unsaved changes?" for `useUnsavedGuard`. Keep editing is the safe default. */
export default function UnsavedChangesDialog({
  open,
  onKeepEditing,
  onDiscard,
}: {
  open: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
}) {
  const { getUiLabel } = useUiLabels();
  return (
    <Dialog
      description={getUiLabel("COMMON_UNSAVED_BODY")}
      footer={
        <div className="flex gap-2">
          <LabelButton
            labelKey="COMMON_UNSAVED_STAY_BUTTON"
            onClick={onKeepEditing}
            type="button"
          />
          <LabelButton
            labelKey="COMMON_UNSAVED_DISCARD_BUTTON"
            onClick={onDiscard}
            type="button"
            variant="outline"
          />
        </div>
      }
      onOpenChange={(next) => {
        if (!next) onKeepEditing();
      }}
      open={open}
      role="alertdialog"
      title={getUiLabel("COMMON_UNSAVED_TITLE")}
    >
      <span />
    </Dialog>
  );
}
