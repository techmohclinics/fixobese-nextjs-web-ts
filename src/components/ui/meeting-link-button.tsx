"use client";

import { useId, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import { openMeetingLink } from "@/lib/meeting-link";
import Button, { type ButtonVariant } from "@/components/ui/button";

type MeetingLinkButtonProps = {
  /** The staff-pasted link; validated on click. */
  url: string | null | undefined;
  /** Button text, for example a "Join" key. */
  labelKey: PlainUiLabelKey;
  /** Hosts allowed in addition to nothing else; defaults to Meet and Zoom. */
  allowedHosts?: readonly string[];
  /** Called after a valid link was opened (for example to write the activity log). */
  onOpened?: (url: string) => void;
  /** For example while the link is still being generated; the caller decides the copy elsewhere. */
  disabled?: boolean;
  variant?: ButtonVariant;
  className?: string;
};

/**
 * Opens a meeting link in a new tab only when it passes the allow-list
 * (FND-016 AC-1/AC-2). A rejected link opens nothing and shows an inline message.
 */
export default function MeetingLinkButton({
  allowedHosts,
  className,
  disabled,
  labelKey,
  onOpened,
  url,
  variant,
}: MeetingLinkButtonProps) {
  const { getUiLabel } = useUiLabels();
  const [rejected, setRejected] = useState(false);
  const messageId = useId();

  return (
    <div className="grid gap-1.5">
      <Button
        aria-describedby={rejected ? messageId : undefined}
        className={className}
        disabled={disabled}
        onClick={() => {
          const result = openMeetingLink(url ?? "", { allowedHosts });
          setRejected(!result.ok);
          if (result.ok) onOpened?.(result.url);
        }}
        variant={variant}
      >
        {getUiLabel(labelKey)}
        <ExternalLink aria-hidden="true" className="size-4" />
        <span className="sr-only">
          {getUiLabel("COMMON_MEETING_OPENS_ARIA")}
        </span>
      </Button>
      {rejected ? (
        <p className="text-sm text-destructive" id={messageId} role="alert">
          {getUiLabel("COMMON_MEETING_LINK_INVALID")}
        </p>
      ) : null}
    </div>
  );
}
