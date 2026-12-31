"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  mergeNotifications,
  unreadCountOf,
  NOTIFICATION_PAGE_SIZE,
  NOTIFICATION_POLL_MS,
  type AppNotification,
  type NotificationsApi,
} from "@/lib/notifications";

/**
 * Notification state for the bell and panel (FND-014): initial load, 60 s polling
 * while the tab is visible, "Load more", optimistic mark-read with rollback.
 */
export default function useNotifications(
  api: NotificationsApi,
  pollMs = NOTIFICATION_POLL_MS,
) {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadingMoreRef = useRef(false);
  const [error, setError] = useState<unknown>(null);
  /** The ERP's count of all unread; the loaded rows can be fewer than that. */
  const [serverUnread, setServerUnread] = useState<number | null>(null);
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const refresh = useCallback(async () => {
    try {
      const page = await api.list({ limit: NOTIFICATION_PAGE_SIZE });
      setItems((current) => mergeNotifications(current, page.items));
      setHasMore((previous) =>
        itemsRef.current.length === 0 ? page.hasMore : previous || page.hasMore,
      );
      if (typeof page.unreadCount === "number")
        setServerUnread(page.unreadCount);
      setError(null);
    } catch (failure) {
      // Keep what we have; the bell state is unchanged by a failed poll.
      setError(failure);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    const start = setTimeout(() => void refresh(), 0);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, pollMs);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(start);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, pollMs]);

  const loadMore = useCallback(async () => {
    // One page at a time: scrolling can ask again before the last answer arrives.
    if (loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    const oldest = itemsRef.current[itemsRef.current.length - 1];
    try {
      const page = await api.list({
        limit: NOTIFICATION_PAGE_SIZE,
        before: oldest?.createdAt,
      });
      setItems((current) => mergeNotifications(current, page.items));
      setHasMore(page.hasMore);
      setError(null);
    } catch (failure) {
      setError(failure);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [api]);

  /** Optimistic: the dot goes at once; a failed call puts the row back to unread. */
  const markRead = useCallback(
    async (id: string) => {
      const target = itemsRef.current.find((item) => item.id === id);
      if (!target || target.read) return;
      setItems((current) =>
        current.map((item) =>
          item.id === id ? { ...item, read: true } : item,
        ),
      );
      setServerUnread((n) => (n === null ? n : Math.max(0, n - 1)));
      try {
        await api.markRead(id);
      } catch {
        setServerUnread((n) => (n === null ? n : n + 1));
        setItems((current) =>
          current.map((item) =>
            item.id === id ? { ...item, read: false } : item,
          ),
        );
      }
    },
    [api],
  );

  return {
    items,
    hasMore,
    loading,
    loadingMore,
    error,
    unreadCount: serverUnread ?? unreadCountOf(items),
    refresh,
    loadMore,
    markRead,
  };
}

export type NotificationsState = ReturnType<typeof useNotifications>;
