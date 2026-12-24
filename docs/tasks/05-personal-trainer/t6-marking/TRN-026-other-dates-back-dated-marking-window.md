# TRN-026 — Other dates (back-dated marking window)

| Field | Value |
| ----- | ----- |
| Epic | T6 Marking |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | OD-8 |
| Depends on | TRN-023, TRN-030 |
| FRD reference | Gym_Trainer.txt 6.2; m1.txt 4.5; DEVELOPMENT_PLAN 13.1 #4, 13.4 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Exercise logs are not built (ERP B22 to B28). Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — The trainer can mark a past date within the back-dated marking window set by Super-admin (documented default 2 days: yesterday and the day before). Older days open read-only; future dates cannot be marked.

**Scope** — In: date selector on the marking screen, window evaluation on server, read-only state and message, boundaries. Out: changing the setting.

**Acceptance criteria**
- AC-1 With N = 2 and today = 8 Dec, 8 Dec, 7 Dec and 6 Dec are markable; 5 Dec (day N+1 = 3 days ago) opens read-only with "Days more than 2 days ago can no longer be marked."
- AC-2 N comes from the setting; with N = 0 only today is markable; with N = 7 seven past days.
- AC-3 Future dates: the picker disables them; a direct URL or API request is rejected with "Future dates can't be marked."
- AC-4 Date boundary uses the clinic timezone (a trainer in another timezone sees the clinic date).
- AC-5 A back-dated marking is saved with the real timestamp of saving and the plan date it applies to; the patient's Mark exercise screen follows the same window.
- AC-6 Undo for back-dated markings follows TRN-025 against the day of saving (not the exercise date).
- AC-7 Plan version in force on that past date is used for targets.
- AC-8 Read-only view shows what was recorded and the TRN-008 set log.
- AC-9 Phone/tablet picker is a native-friendly date control; disabled dates have text reasons.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: server evaluates window
- [ ] Audit: back-dated mark flagged
- [ ] Notifications: as TRN-024
- [ ] API adapter: `getTrainerSettings.backdateDays`
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_MARK_DATE_LABEL | Date | picker |
| TRAINER_MARK_DATE_BACKDATED_NOTE | You are marking {date}. | notice |
| TRAINER_MARK_WINDOW_READONLY | Days more than {days} days ago can no longer be marked. | read-only message |
| TRAINER_MARK_WINDOW_READONLY_ONE | Days more than 1 day ago can no longer be marked. | singular |
| TRAINER_MARK_WINDOW_TODAY_ONLY | Only today can be marked. | message (N = 0) |
| TRAINER_MARK_DATE_FUTURE_ARIA | Future dates can't be marked | disabled aria |
| existing: TRAINER_MARK_FUTURE_ERROR (TRN-023) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-026-01 | Unit | P0 | N=2, today 8 Dec | Window fn for 8, 7, 6, 5 Dec | Allowed, allowed, allowed, read-only | AC-1 |
| TC-TRN-026-02 | E2E | P0 | Same | Open 5 Dec | Read-only; "Days more than 2 days ago can no longer be marked."; no inputs | AC-1 |
| TC-TRN-026-03 | Unit | P1 | N=0 and N=7 | Window fn | Only today; seven past days | AC-2 |
| TC-TRN-026-04 | Authz | P0 | Future date 9 Dec | Direct URL; POST save | "Future dates can't be marked."; 400/403 | AC-3 |
| TC-TRN-026-05 | Unit | P0 | Clinic IST 00:10 on 8 Dec = 18:40 UTC 7 Dec; browser New York | Today | 8 Dec | AC-4 |
| TC-TRN-026-06 | API | P1 | Mark 7 Dec on 8 Dec 10:00 | Save and read | Date 7 Dec, savedAt 8 Dec 10:00 | AC-5 |
| TC-TRN-026-07 | API | P1 | Back-dated marking saved on 8 Dec | Undo on 8 Dec 23:00 / 9 Dec 00:01 | Allowed / rejected | AC-6 |
| TC-TRN-026-08 | API | P1 | Plan edited 7 Dec | Mark 6 Dec | Targets from the version valid on 6 Dec | AC-7 |
| TC-TRN-026-09 | E2E | P2 | 375 / 768 viewports | Pick dates | Usable picker; disabled reasons | AC-9 |
| TC-TRN-026-10 | API | P0 | Server window API bypass: save 5 Dec | POST | Rejected 403 | AC-1 |
| TC-TRN-026-LBL | Unit | P1 | none | Label check | Keys exist | all |

**Status transition notes** — QA includes day N and N+1 boundary at clinic midnight (DEVELOPMENT_PLAN 13.4).

## Progress (2026-12-24)
- Built: a date picker on the marking screen (native date control, no future dates; unsaved ticks are asked about first), a future date typed in the address is refused with "Future dates can't be marked." without asking the ERP, and a day the ERP says cannot be marked (outside the back-dated window, or a role that may not mark) opens read only with the recorded values and no Save, Mark all or Undo. The window itself (days back, the clinic date, the plan version of that day) is applied by the ERP. Tests TC-TRN-026-01 (the window rule in the library), 03, 04.
- Not built: the exact message "Days more than {n} days ago can no longer be marked." because the window is not in the day answer (ERP question 54); a generic read-only line is shown instead. The "Mark exercises" shortcut hiding on the workout page's Today tab is not done.
- Not checked in a browser or against the real ERP.
