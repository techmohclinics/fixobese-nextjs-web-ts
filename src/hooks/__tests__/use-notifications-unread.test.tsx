import { describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import useNotifications from "@/hooks/use-notifications";
import type { AppNotification, NotificationsApi } from "@/lib/notifications";

const item = (id: string, read = false): AppNotification => ({
  id,
  type: "patient",
  title: `T ${id}`,
  description: "d",
  createdAt: `2026-12-28T10:0${id}:00.000Z`,
  read,
  target: { id: "FXO-1" },
});

const apiWith = (
  items: AppNotification[],
  unreadCount: number | undefined,
  markRead: NotificationsApi["markRead"] = async () => undefined,
): NotificationsApi => ({
  list: vi.fn(async () => ({ items, hasMore: true, unreadCount })),
  markRead: vi.fn(markRead),
});

describe("TC-END-028-09 the bell counts all unread, as the ERP counts them", () => {
  it("TC-END-028-09 uses the ERP's unread count when older unread rows are not loaded", async () => {
    // The first page is all read, but 7 older items are still unread.
    const api = apiWith([item("1", true), item("2", true)], 7);
    const { result } = renderHook(() => useNotifications(api, 60_000));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.unreadCount).toBe(7);
  });

  it("TC-END-028-09 falls back to counting the loaded rows when the ERP sends no count", async () => {
    const api = apiWith([item("1"), item("2", true)], undefined);
    const { result } = renderHook(() => useNotifications(api, 60_000));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.unreadCount).toBe(1);
  });

  it("TC-END-028-09 marking a row read lowers the count at once, and a failed call puts it back", async () => {
    const api = apiWith([item("1"), item("2")], 13, async () => {
      throw new Error("down");
    });
    const { result } = renderHook(() => useNotifications(api, 60_000));
    await waitFor(() => expect(result.current.unreadCount).toBe(13));
    await act(async () => {
      await result.current.markRead("1");
    });
    expect(result.current.unreadCount).toBe(13);

    const ok = apiWith([item("1"), item("2")], 13);
    const second = renderHook(() => useNotifications(ok, 60_000));
    await waitFor(() => expect(second.result.current.unreadCount).toBe(13));
    await act(async () => {
      await second.result.current.markRead("1");
    });
    expect(second.result.current.unreadCount).toBe(12);
  });
});
