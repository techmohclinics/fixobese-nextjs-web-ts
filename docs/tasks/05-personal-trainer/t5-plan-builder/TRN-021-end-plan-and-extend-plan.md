# TRN-021 — End plan and Extend plan

| Field | Value |
| ----- | ----- |
| Epic | T5 Plan builder |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-019, TRN-029 |
| FRD reference | Gym_Trainer.txt 5.5 (End plan, Extend plan); m1.txt 6.2 |

**Description** — End plan ends the plan today with a reason; the app then shows "Workout plan has finished". Extend plan adds 1 to 4 weeks copied from the last week.

**Scope** — In: End dialog with reason, Extend dialog, effects on status/alerts, audit. Out: scheduling a future end.

**Acceptance criteria**
- AC-1 "End plan" (on workout page and builder) opens a dialog with Reason (mandatory, 1–300 characters, free text; ASSUMPTION - FRD says "with a reason" without format; confirm whether a reason list exists) and a warning "The plan ends today. Today's saved markings stay."
- AC-2 On confirm the plan's end date becomes today, future days are removed from the patient's view, past and today's markings stay, status becomes Finished, the patient app state becomes "Workout plan has finished" (when there is no other plan) with the real last plan dates, and an audit record with the reason is stored.
- AC-3 After ending, the "no new plan" alert (TRN-005) appears and "Create plan" returns on My patients.
- AC-4 "Extend plan" asks "Add how many weeks?" with options 1, 2, 3, 4 (0 and 5 not selectable); preview of the new end date; the new weeks are copies of the last week; allowed only on a running plan; extension must not overlap a following published plan ("Extending would overlap the next plan.").
- AC-5 On confirm the plan end date moves by weeks x 7 days, the push "Your trainer updated your plan" is sent, the ending-soon alert disappears when the new end date is outside the warning period, and an audit record is stored.
- AC-6 The plan's total length after extension may exceed 12 weeks (the 1–12 limit applies at creation only) ASSUMPTION - confirm.
- AC-7 A finished or ended plan cannot be extended or ended again; buttons hidden and server rejects (409).
- AC-8 Double submit of End or Extend is idempotent.
- AC-9 Phone/tablet dialogs usable; Reason field keyboard-safe.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: author, Admin/Support, Super-admin within scope
- [ ] Audit: end (with reason), extend (weeks)
- [ ] Notifications: extend push; "finished" state; alerts
- [ ] API adapter: `endPlan`, `extendPlan`
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_END_BUTTON | End plan | button |
| TRAINER_END_TITLE | End this plan today? | dialog |
| TRAINER_END_REASON_LABEL | Reason | field |
| TRAINER_END_REASON_ERROR | Enter a reason (up to 300 characters). | error |
| TRAINER_END_WARNING | The plan ends today. Today's saved markings stay. | helper |
| TRAINER_END_CONFIRM_BUTTON | End plan | button |
| TRAINER_END_DONE_TOAST | Plan ended | toast |
| TRAINER_EXTEND_BUTTON | Extend plan | button |
| TRAINER_EXTEND_TITLE | Add how many weeks? | dialog |
| TRAINER_EXTEND_OPTION | {weeks} | option (1–4; plural handled with TRAINER_EXTEND_WEEKS_UNIT) |
| TRAINER_EXTEND_WEEKS_UNIT | weeks | unit |
| TRAINER_EXTEND_HELPER | New weeks are copied from the last week. | helper |
| TRAINER_EXTEND_NEW_END | New end date: {date} | preview |
| TRAINER_EXTEND_OVERLAP_ERROR | Extending would overlap the next plan. | error |
| TRAINER_EXTEND_CONFIRM_BUTTON | Extend | button |
| TRAINER_EXTEND_DONE_TOAST | Plan extended by {weeks} weeks | toast |
| TRAINER_PLAN_ALREADY_FINISHED_ERROR | This plan has already finished. | error |
| TRAINER_APP_FINISHED_STATE | Workout plan has finished | patient app state (exact text) |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-021-01 | Component | P0 | Running plan | Open End dialog; submit empty; 300 chars; 301 chars | Empty error; 300 ok; 301 error | AC-1 |
| TC-TRN-021-02 | E2E | P0 | Plan 6 Oct–2 Nov, today 20 Oct, marks on 19 and 20 Oct | End with reason "Patient travelling" | End date 20 Oct; future gone; marks kept; status Finished; app state "Workout plan has finished" with "6 Oct – 20 Oct"; audit has reason | AC-2 |
| TC-TRN-021-03 | E2E | P1 | After end | Check Today alerts and My patients | "plan finished, no new plan" alert; Create plan shown | AC-3 |
| TC-TRN-021-04 | Unit | P0 | Running plan | Weeks options | 1..4 only; 0, 5 impossible; API rejects 5 | AC-4 |
| TC-TRN-021-05 | API | P1 | Next plan starts 3 Nov | Extend by 1 week from plan ending 2 Nov | 409 "Extending would overlap the next plan." | AC-4 |
| TC-TRN-021-06 | E2E | P0 | Plan ends 2 Nov, last week W4 | Extend 2 weeks | End 16 Nov; W5, W6 copies of W4; push; ending-soon alert gone | AC-4, AC-5 |
| TC-TRN-021-07 | API | P2 | 12-week plan | Extend 1 | Accepted (13 weeks) per assumption | AC-6 |
| TC-TRN-021-08 | API | P0 | Finished plan | Extend / End | 409; buttons hidden | AC-7 |
| TC-TRN-021-09 | API | P1 | End double submit | Click twice | One end event | AC-8 |
| TC-TRN-021-10 | Authz | P0 | Unassigned patient | POST end | 404; denied audit | AC-2 |
| TC-TRN-021-11 | E2E | P2 | 375 / 768 viewports | Use both dialogs | Usable | AC-9 |
| TC-TRN-021-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: End plan and Extend plan on the builder and on the Plan tab of the patient page, using the existing dialogs and the ERP's rules for when they show. Deviation: End plan asks for one of the ERP's four reasons, not free text. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
