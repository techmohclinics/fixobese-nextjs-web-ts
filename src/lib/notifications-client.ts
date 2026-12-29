import { apiRequest } from "@/lib/api/client";
import type { AppNotification, NotificationsApi } from "@/lib/notifications";

type Page = { items: AppNotification[]; hasMore: boolean; unreadCount: number };

/** Browser adapter for the notification routes. Polling these is not session activity (`lib/idle.ts`). */
export const notificationsApi: NotificationsApi = {
  async list({ limit, before }) {
    const { data } = await apiRequest<Page>("/api/notifications", {
      params: { limit, before },
    });
    return {
      items: data.items,
      hasMore: data.hasMore,
      unreadCount: data.unreadCount,
    };
  },
  async markRead(id) {
    await apiRequest("/api/notifications/read", {
      method: "POST",
      body: { ids: [id] },
    });
  },
};
