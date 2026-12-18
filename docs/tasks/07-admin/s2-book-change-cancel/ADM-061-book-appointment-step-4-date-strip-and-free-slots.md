# ADM-061 — Book appointment Step 4: date strip and free slots

| Field | Value |
| ----- | ----- |
| Epic | S2 Book, change and cancel |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B36 (free slots per practitioner and day) |
| Depends on | ADM-060, ADM-073 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 4.4 |

**ERP guide v2 (2026-12-15)** — `portal.scheduling.free_days` (date strip, `next_day`) and `portal.scheduling.free_slots` (times with `free`) exist; `book` still re-checks and answers `SLOT_TAKEN` when a time was taken since.

**Description** — Replaces the typed time of ADM-060 with the FRD design: month label and the next 7 clinic days (Sunday closed), a dot on days with free slots, days with none disabled, default the practitioner's next free day; 'Doctor's available slots' from the practitioner schedule where taken, blocked (leave) and past slots are disabled; exactly one slot must be chosen. 'Confirm booking' still rechecks the slot server-side.

Blocked until the ERP builds a free-slot endpoint (B36). The task defines the adapter contract we need: per clinic, practitioner, mode and date range return `days[{date, has_free}]` and `slots[{starts_at, free, reason}]`. Open question 16: ERP to confirm the contract and the `reason` values (taken, leave, past, closed).

**Scope** — In: Date strip, dot markers, slot grid, default day, disabled reasons, keeping ADM-060 as fallback behind a flag. Out: Practitioner schedule editing (ADM-073).

**Acceptance criteria**
- AC-1 Given Step 4, Then the strip shows the month label and the next 7 clinic days (no Sunday) and the first day with free slots is preselected.
- AC-2 Given a day has no free slot, Then it is disabled; a day with free slots shows a dot.
- AC-3 Given a day is chosen, Then the doctor's slots from the schedule are listed and taken, blocked (leave) and past slots are disabled.
- AC-4 Given no slot is chosen, Then Continue is disabled; choosing one enables it (mandatory).
- AC-5 Given the mode is changed, Then free days and slots are refetched for the new mode.
- AC-6 Given a slot becomes taken before confirmation, Then confirm returns SLOT_TAKEN and the strip refreshes on return.
- AC-7 Given the free-slot endpoint fails, Then the screen falls back to the typed time of ADM-060 and shows a notice.
- AC-8 Given a practitioner outside the user's clinics, Then the server answers 403 and no slots are shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_BOOK_SLOTS_TITLE | Available on {day} | Slot list heading |
| ADMIN_BOOK_SLOTS_EMPTY | No free slots on this day | Empty |
| ADMIN_BOOK_STRIP_ARIA | Choose a date | Date strip |
| ADMIN_BOOK_SLOT_ARIA | {time}, {state} | Slot button |
| ADMIN_BOOK_SLOT_TAKEN_BADGE | Taken | Disabled slot |
| ADMIN_BOOK_SLOT_BLOCKED_BADGE | Blocked | Disabled slot |
| ADMIN_BOOK_SLOTS_FALLBACK_NOTICE | Free slots are not available right now. Enter the time yourself. | Fallback |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-061-01 | E2E | P1 | Stub slots for 7 days | Open Step 4 | Strip, dots, default day | AC-1, AC-2 |
| TC-ADM-061-02 | Component | P1 | Day with mixed slots | Open day | Disabled states | AC-3 |
| TC-ADM-061-03 | Component | P0 | No slot picked | Check Continue | Disabled | AC-4 |
| TC-ADM-061-04 | Component | P1 | Switch mode | Click Online | Refetch | AC-5 |
| TC-ADM-061-05 | E2E | P1 | Slot taken at confirm | Confirm | SLOT_TAKEN and refreshed strip | AC-6 |
| TC-ADM-061-06 | API | P1 | Endpoint 500 | Open | Fallback typed time + notice | AC-7 |
| TC-ADM-061-07 | Authz | P0 | Foreign practitioner | Call | 403 not-found state | AC-8 |
| TC-ADM-061-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — Not started. It replaces Step 4 of the booking wizard (ADM-057 to ADM-060), and none of the wizard exists in the portal yet (no booking screens, no `scheduling.book` call). The ERP endpoints (`free_days`, `free_slots`) are ready; build it with the wizard.

**Progress notes (2026-12-18)** — Built together with ADM-060 on the existing `free-days` and `free-slots` routes (they are in guide v2, so B36 is no longer a blocker for the date strip). Days with no free time are disabled; times that are taken or blocked are disabled; the first free day is chosen first. The `startsAt` string goes to `book` exactly as the ERP gave it. Tests: TC-ADM-060-01 and 03.
