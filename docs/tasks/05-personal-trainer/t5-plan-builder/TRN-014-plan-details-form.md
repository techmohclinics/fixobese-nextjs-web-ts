# TRN-014 — Plan details form

| Field | Value |
| ----- | ----- |
| Epic | T5 Plan builder |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | OD-8 (value only) |
| Depends on | TRN-002, TRN-030, FND-017 |
| FRD reference | Gym_Trainer.txt 5, 5.1 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Workout plans are not built on the ERP side (B21 to B28). Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — First step of the builder: Patient, Plan name, Start date, Number of weeks, calculated End date, and Start from. Opens from the sidebar (no patient), My patients (Create plan) or the workout page (patient pre-filled).

**Scope** — In: fields, validation, defaults, start-from copy sources and pickers. Out: week/day editing (TRN-015).

**Acceptance criteria**
- AC-1 Patient: mandatory; only patients assigned to the trainer at authorized clinics are listed (search by name/ID); pre-filled and locked when opened from a patient (changeable only from the sidebar entry); error "Choose a patient."
- AC-2 Plan name: mandatory, maximum 40 characters; counter "{n}/40"; 41st character rejected; error "Enter a plan name."
- AC-3 Start date: mandatory; default = next Monday after today, or the day after the patient's current plan ends when one runs; cannot be in the past; cannot overlap a running or published future plan of the same patient (including draft-to-publish check at publish time).
- AC-4 Number of weeks: mandatory; default = Super-admin default plan length (documented default 4); whole number from 1 to 12; 0, 13 and decimals rejected.
- AC-5 End date: read-only, = start date + weeks × 7 − 1 day (e.g. start Mon 6 Oct, 4 weeks -> Sun 2 Nov); recalculated on any change; shown in the clinic timezone.
- AC-6 Start from: radio "Blank plan" (default), "Copy patient's last plan" (disabled with hint when the patient has no earlier plan), "Copy from another patient" which shows a Patient picker (assigned patients only) and a Plan picker (that patient's plans, newest first). Choosing a source copies focus and exercises into weeks; if copied length differs from the number of weeks: shorter -> extra weeks blank, longer -> extra weeks dropped with a notice.
- AC-7 Changing Start from after exercises were entered asks for confirmation "Replace what you've entered?" before discarding.
- AC-8 Changing the patient after a copy-from-another-patient clears the source selection.
- AC-9 Leaving the page with unsaved changes asks for confirmation.
- AC-10 Phone/tablet: single-column form; date picker native-friendly; fields >= 44 px.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: patient list and copy sources from scope service (a plan of a non-assigned patient cannot be copied)
- [ ] Audit: plan created/draft saved (TRN-019)
- [ ] Notifications: N/A
- [ ] API adapter: `listAssignablePatients`, `listPlansForCopy`, `getTrainerSettings`
- [ ] Accessibility: labels, errors linked with `aria-describedby`
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_BUILDER_TITLE_NEW | New plan | heading |
| TRAINER_BUILDER_TITLE_EDIT | Edit plan | heading |
| TRAINER_BUILDER_PATIENT_LABEL | Patient | field |
| TRAINER_BUILDER_PATIENT_PLACEHOLDER | Search your patients | field |
| TRAINER_BUILDER_PATIENT_ERROR | Choose a patient. | error |
| TRAINER_BUILDER_NAME_LABEL | Plan name | field |
| TRAINER_BUILDER_NAME_PLACEHOLDER | Strength foundation | placeholder |
| TRAINER_BUILDER_NAME_HELPER | Shown to the patient in the app. | helper |
| TRAINER_BUILDER_NAME_COUNTER | {count}/40 | counter |
| TRAINER_BUILDER_NAME_ERROR | Enter a plan name. | error |
| TRAINER_BUILDER_START_LABEL | Start date | field |
| TRAINER_BUILDER_START_ERROR_REQUIRED | Choose a start date. | error |
| TRAINER_BUILDER_START_ERROR_PAST | Start date can't be in the past. | error |
| TRAINER_BUILDER_START_ERROR_OVERLAP | This plan would overlap the patient's plan "{plan}" ({start} – {end}). | error |
| TRAINER_BUILDER_WEEKS_LABEL | Number of weeks | field |
| TRAINER_BUILDER_WEEKS_ERROR | Enter a whole number of weeks from 1 to 12. | error |
| TRAINER_BUILDER_END_LABEL | End date | field (read-only) |
| TRAINER_BUILDER_START_FROM_LABEL | Start from | radio group |
| TRAINER_BUILDER_START_FROM_BLANK | Blank plan | radio |
| TRAINER_BUILDER_START_FROM_LAST | Copy patient's last plan | radio |
| TRAINER_BUILDER_START_FROM_LAST_DISABLED | This patient has no earlier plan. | hint |
| TRAINER_BUILDER_START_FROM_OTHER | Copy from another patient | radio |
| TRAINER_BUILDER_COPY_PATIENT_LABEL | Patient to copy from | picker |
| TRAINER_BUILDER_COPY_PLAN_LABEL | Plan to copy | picker |
| TRAINER_BUILDER_COPY_PLAN_ERROR | Choose a patient and a plan to copy. | error |
| TRAINER_BUILDER_COPY_LONGER_NOTICE | The copied plan is longer than {weeks} weeks. Extra weeks were not copied. | notice |
| TRAINER_BUILDER_COPY_SHORTER_NOTICE | The copied plan is shorter than {weeks} weeks. Remaining weeks are blank. | notice |
| TRAINER_BUILDER_REPLACE_CONFIRM | Replace what you've entered? | confirm |
| TRAINER_BUILDER_LEAVE_CONFIRM | You have unsaved changes. Leave without saving? | confirm |
| existing: COMMON_BUTTON_CANCEL, COMMON_BUTTON_CONTINUE | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-014-01 | E2E | P0 | Open builder from Anita Rao's page | Look at Patient | Pre-filled and locked | AC-1 |
| TC-TRN-014-02 | Authz | P0 | Sidebar entry; unassigned patient | Search patient; POST plan with that id | Not listed; API 404 | AC-1 |
| TC-TRN-014-03 | Unit | P0 | Name 40 and 41 chars; empty | Validate | 40 ok; 41 blocked; empty "Enter a plan name." | AC-2 |
| TC-TRN-014-04 | Unit | P0 | Today Wed 8 Dec 2026; no plan | Default start | Mon 14 Dec 2026 | AC-3 |
| TC-TRN-014-05 | Unit | P0 | Current plan ends Sun 20 Dec | Default start | Mon 21 Dec | AC-3 |
| TC-TRN-014-06 | Unit | P0 | Today 8 Dec | Start 7 Dec / 8 Dec | 7 Dec error "Start date can't be in the past."; 8 Dec accepted | AC-3 |
| TC-TRN-014-07 | API | P0 | Running plan 6 Oct–2 Nov | Start 2 Nov / 3 Nov | 2 Nov overlap error; 3 Nov accepted | AC-3 |
| TC-TRN-014-08 | Unit | P0 | Weeks 0,1,12,13,2.5 | Validate | 1 and 12 pass; 0, 13, 2.5 fail | AC-4 |
| TC-TRN-014-09 | Unit | P0 | Default length 4 | Open new plan | Weeks = 4; if setting 6 -> 6 | AC-4 |
| TC-TRN-014-10 | Unit | P0 | Start Mon 6 Oct, 4 weeks; 1 week; 12 weeks | End date | Sun 2 Nov; Sun 12 Oct; Sun 28 Dec | AC-5 |
| TC-TRN-014-11 | Component | P1 | Patient with no earlier plan | Look at radios | Copy last disabled with hint | AC-6 |
| TC-TRN-014-12 | E2E | P0 | Copy from patient B's 6-week plan into 4 weeks | Select, apply | 4 weeks filled; notice about extra weeks | AC-6 |
| TC-TRN-014-13 | Authz | P0 | Plan of unassigned patient C | Request in copy picker/API | Not listed; API 404 | AC-6 |
| TC-TRN-014-14 | E2E | P1 | Exercises entered | Switch Start from | Confirm "Replace what you've entered?" | AC-7 |
| TC-TRN-014-15 | E2E | P2 | Dirty form | Click sidebar link | Leave confirmation | AC-9 |
| TC-TRN-014-16 | E2E | P1 | 375 / 768 viewports | Fill form | Single column; usable | AC-10 |
| TC-TRN-014-17 | A11y | P2 | Screen reader | Trigger errors | Errors announced and linked | AC-2 |
| TC-TRN-014-LBL | Unit | P1 | none | Label check | Keys exist | all |

**Status transition notes** — QA with default length 4 and with a changed value once OD-8 delivers the setting.

## Progress (2026-12-24)
- Built: `/plan-builder` (choose one of your patients) and `/patients/{id}/plan` (the builder); the workout page shows Create plan, Edit plan and Continue draft, and My patients' Create plan opens the builder. Plan name with a 40-character counter, start date (not in the past), weeks 1 to 12 (shrinking over filled weeks asks first), read-only end date = start + weeks × 7 − 1, defaults from the ERP, Start from Blank / patient's last plan / another patient's plan (replacing entered days asks first; inactive exercises are named). Deviation: the patient is fixed once the builder is open (choose another patient from the sidebar picker). Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
