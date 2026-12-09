# FND-014 — Notifications panel and bell

| Field | Value |
| ----- | ----- |
| Epic | C — Portal shell and notifications |
| Portal | All three |
| Type | Feature |
| Priority | P1 |
| Initial status | BACKLOG |
| Blocked by | OD-1 (notification list/read contract) |
| Depends on | FND-006, FND-001, FND-004 |
| FRD reference | Dietitian 2.3 and 11; Endocrinologist 2.3 and 10; DEVELOPMENT_PLAN.md 3.7, 5.A.7, 5.B.8, 5.C.8 |

**Description** — Side panel (drawer) opened from the top-bar bell. Lists in-portal notifications newest first. Row = title, one-line description, time (HH:MM for today, DD MMM for older). Clicking a row opens the related screen (patient, consultation, diet review, flag, plan...) and marks it read. Unread red dot on the bell. Empty state "No notifications yet.". Notification triggers and texts belong to each portal's tasks; this task renders and manages state generically.

**Scope**
- In: panel + bell wiring; list fetch (paged, latest 50 first, "Load more"); unread count; mark-read on open (optimistic, rollback on failure); target resolver map (`type` -> route) with unavailable-target fallback; polling every 60 s while the tab is visible (does not count as idle activity, FND-011) or push if backend offers; duplicate suppression by notification id; out-of-order sort by `createdAt` UTC; read-state race handling (two tabs); close button, Escape, focus return to bell.
- Out: generating notifications (backend); per-portal trigger lists (DIE/END/TRN tasks).

**Acceptance criteria**
- AC-1 Given notifications at 09:15 today, 18:02 yesterday and 28 Nov, then the list shows newest first; items from the clinic-local current day show "HH:MM" (for example "09:15") and older items show "DD MMM" (for example "07 Dec", "28 Nov"), using the clinic timezone (OD-6); "18:02" is shown only if the item is from today.
- AC-2 Given the panel opens, then each row shows title, one-line description (truncated with ellipsis, full text in `title`/SR), and time; unread rows have a visible dot and bold title.
- AC-3 Given a row is clicked, then the target screen opens, the notification is marked read (the dot disappears, bell dot recalculates) and the panel closes; if marking fails, the target still opens and the row stays unread (retry on next open).
- AC-4 Given zero notifications, then the panel shows "No notifications yet." and the bell has no dot.
- AC-5 Given the same notification id arrives twice (poll overlap or retry), then one row is shown; given out-of-order delivery (older arrives later), then it is inserted by `createdAt`, not appended.
- AC-6 Given the target patient/consultation/flag no longer exists or is out of the user's scope (care team reassigned), then clicking shows a non-disclosing "no longer available" message and marks the notification read; no details of the target are shown.
- AC-7 Given the same notification is opened in two tabs, then the second mark-read is idempotent, both tabs converge to read on next poll (no error).
- AC-8 Given unread exist, the bell shows a red dot; with 0 unread, none; the count is never negative.
- AC-9 Given the panel, then Close button, Escape and outside click close it, focus returns to the bell, and the list is a `role="list"` of buttons reachable by keyboard.
- AC-10 Given the list API fails, then an inline error with retry shows and the bell state is unchanged.
- AC-11 Given a notification type unknown to the client, then it renders with its title/description and a non-navigating row (no crash).

**Checklist**
- [ ] Dev · [ ] Labels · [ ] Authorization (server returns only own notifications; target open re-checks scope per FND-012) · [ ] Audit: n/a · [ ] Notifications (this task) · [ ] API adapter (`notifications.list`, `notifications.markRead`) · [ ] Accessibility · [ ] Responsive (full-width on phone) · [ ] Tests written · [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| NOTIF_PANEL_TITLE | Notifications | Panel heading |
| NOTIF_PANEL_CLOSE_ARIA | Close notifications | Close button |
| NOTIF_PANEL_EMPTY | No notifications yet. | Empty (FRD exact) |
| NOTIF_ROW_UNREAD_ARIA | Unread | Row SR text |
| NOTIF_TARGET_UNAVAILABLE | This item is no longer available. (proposed) | Unavailable target |
| NOTIF_LOAD_MORE_BUTTON | Load more (proposed) | List footer |
| NOTIF_LOAD_ERROR | We couldn't load notifications. (proposed) | Error |
| existing: SHELL_BELL_ARIA, SHELL_BELL_UNREAD_ARIA, COMMON_BUTTON_CLOSE, COMMON_BUTTON_TRY_AGAIN | | |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-014-01 | Unit | P0 | Clock 2026-12-08 12:00 clinic tz; items 08:30 today, 22:10 on 07 Dec, 28 Nov | Format | "08:30", "07 Dec", "28 Nov"; order 08:30, 07 Dec, 28 Nov | AC-1 |
| TC-FND-014-02 | Component | P0 | 3 items, 1 unread | Open panel | Rows show title, one-liner, time; unread dot only on the unread row | AC-2, AC-8 |
| TC-FND-014-03 | Component | P0 | Unread item for patient FXO-0012 | Click row | Navigates to patient route; item read; bell dot disappears when last unread | AC-3 |
| TC-FND-014-04 | Component | P1 | markRead returns 500 | Click | Target opens; item stays unread; no crash | AC-3 |
| TC-FND-014-05 | Component | P0 | No notifications | Open | "No notifications yet."; no bell dot | AC-4 |
| TC-FND-014-06 | Unit | P1 | Poll returns id N1 twice; older N0 arrives after N1 | Merge | One N1; N0 placed after N1 by createdAt | AC-5 |
| TC-FND-014-07 | Authz | P0 | Notification for patient reassigned away from user | Click | "This item is no longer available."; read; no patient data shown | AC-6 |
| TC-FND-014-08 | Component | P2 | Two tabs | Mark read in tab 1; poll tab 2; click same row in tab 2 | No error; both read | AC-7 |
| TC-FND-014-09 | A11y | P1 | Panel open | Tab, Escape | Focus trap/return to bell; rows reachable | AC-9 |
| TC-FND-014-10 | Component | P2 | List API 503 | Open | Inline error + Try again | AC-10 |
| TC-FND-014-11 | Component | P2 | Type "future_event" | Render and click | Row renders; click does nothing harmful | AC-11 |
| TC-FND-014-LBL | Unit | P1 | Catalogue | Keys exist; panel with keys shows no English | Pass | All |
