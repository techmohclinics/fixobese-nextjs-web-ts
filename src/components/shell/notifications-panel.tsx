"use client";

import { useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import type { NotificationsState } from "@/hooks/use-notifications";
import { errorToLabelKey } from "@/lib/errors/app-error";
import {
  adminNotificationTitleKey,
  formatNotificationTime,
  resolveNotificationTarget,
  type AppNotification,
} from "@/lib/notifications";
import type { PortalRole } from "@/lib/portal-role";
import { cn } from "@/lib/utils";
import Drawer from "@/components/ui/drawer";
import EmptyState from "@/components/ui/empty-state";
import LabelButton from "@/components/ui/label-button";

type NotificationsPanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  state: NotificationsState;
  /** Navigate to a route (for example `router.push`). */
  onNavigate: (href: string) => void;
  /**
   * Re-checks the target against the user's current scope (FND-012). Resolving
   * `false` shows a non-disclosing "no longer available" message instead of navigating.
   */
  isTargetAvailable?: (notification: AppNotification) => Promise<boolean>;
  timeZone?: string;
  now?: () => Date;
  /** Signed-in portal: decides where a notification opens. */
  role?: PortalRole;
};

/**
 * Side panel behind the bell (FND-014): newest first, unread dot and bold title,
 * click opens the target and marks the row read; unknown types do not navigate.
 */
export default function NotificationsPanel({
  isTargetAvailable,
  now = () => new Date(),
  onNavigate,
  onOpenChange,
  open,
  role,
  state,
  timeZone,
}: NotificationsPanelProps) {
  const { getUiLabel } = useUiLabels();
  const [unavailable, setUnavailable] = useState(false);
  const sentinel = useRef<HTMLLIElement | null>(null);
  const { hasMore, loadMore, loadingMore, error, items } = state;
  const canObserve =
    typeof window !== "undefined" && "IntersectionObserver" in window;
  // A failed page stops the automatic loading; the button below is then the way to retry.
  const autoLoad = open && hasMore && !loadingMore && !error;

  // Infinite scroll: the last row of the list asks for the next page when it comes into view.
  useEffect(() => {
    const node = sentinel.current;
    if (!autoLoad || !node || !canObserve) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) void loadMore();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [autoLoad, canObserve, loadMore, items.length]);

  async function handleClick(item: AppNotification) {
    const href = resolveNotificationTarget(item, role);
    setUnavailable(false);
    if (href && isTargetAvailable && !(await isTargetAvailable(item))) {
      void state.markRead(item.id);
      setUnavailable(true);
      return;
    }
    void state.markRead(item.id);
    if (href) {
      onOpenChange(false);
      onNavigate(href);
    }
  }

  const today = now();
  let body;
  if (state.error && state.items.length === 0) {
    body = (
      <div className="grid justify-items-start gap-3" role="alert">
        <p className="text-sm text-destructive">
          {getUiLabel("NOTIF_LOAD_ERROR")}
        </p>
        <LabelButton
          labelKey="COMMON_BUTTON_TRY_AGAIN"
          onClick={() => void state.refresh()}
          variant="outline"
        />
      </div>
    );
  } else if (state.items.length === 0 && !state.loading) {
    body = <EmptyState title={getUiLabel("NOTIF_PANEL_EMPTY")} />;
  } else {
    body = (
      <div className="grid gap-3">
        {unavailable ? (
          <p className="rounded-md bg-muted p-3 text-sm" role="status">
            {getUiLabel("NOTIF_TARGET_UNAVAILABLE")}
          </p>
        ) : null}
        <ul className="grid divide-y rounded-lg border" role="list">
          {state.items.map((item) => (
            <li key={item.id}>
              <button
                className="grid w-full gap-0.5 p-3 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
                onClick={() => void handleClick(item)}
                type="button"
              >
                <span className="flex items-start justify-between gap-3">
                  <span
                    className={cn("text-sm", !item.read && "font-semibold")}
                  >
                    {!item.read ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="mr-2 inline-block size-2 rounded-full bg-destructive"
                        />
                        <span className="sr-only">
                          {getUiLabel("NOTIF_ROW_UNREAD_ARIA")}
                        </span>
                      </>
                    ) : null}
                    {role === "admin"
                      ? getUiLabel(adminNotificationTitleKey(item.title))
                      : item.title}
                  </span>
                  <time
                    className="shrink-0 text-xs text-muted-foreground"
                    dateTime={item.createdAt}
                  >
                    {formatNotificationTime(item.createdAt, today, timeZone)}
                  </time>
                </span>
                <span
                  className="truncate text-sm text-muted-foreground"
                  title={item.description}
                >
                  {item.description}
                </span>
              </button>
            </li>
          ))}
          {hasMore && canObserve ? (
            <li aria-hidden="true" className="h-px" ref={sentinel} />
          ) : null}
        </ul>
        {loadingMore ? (
          <p
            className="text-center text-xs text-muted-foreground"
            role="status"
          >
            {getUiLabel("NOTIF_LOADING_MORE")}
          </p>
        ) : null}
        {hasMore && !loadingMore && (!canObserve || error) ? (
          <LabelButton
            className="w-fit"
            labelKey="NOTIF_LOAD_MORE_BUTTON"
            onClick={() => void state.loadMore()}
            variant="outline"
          />
        ) : null}
      </div>
    );
  }

  return (
    <Drawer
      className="w-full sm:w-[min(100%,24rem)]"
      closeLabel={getUiLabel("NOTIF_PANEL_CLOSE_ARIA")}
      dismissOnBackdrop
      onOpenChange={(next) => {
        if (!next) setUnavailable(false);
        onOpenChange(next);
      }}
      open={open}
      title={getUiLabel("NOTIF_PANEL_TITLE")}
    >
      {body}
    </Drawer>
  );
}
