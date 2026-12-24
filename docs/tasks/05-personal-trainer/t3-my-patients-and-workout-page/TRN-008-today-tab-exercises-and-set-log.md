# TRN-008 — Today tab (exercises and set log)

| Field | Value |
| ----- | ----- |
| Epic | T3 My Patients and workout page |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-007, TRN-027 |
| FRD reference | Gym_Trainer.txt 4.2; m1.txt 2.5, 2.6, 4, 7 |

**Description** — Shows the selected date's exercises as the patient sees them. A date picker moves between dates (future dates blocked). Trainer exercises first, then personal exercises labelled "Set by patient". Row click opens the set-by-set log.

**Scope**
- In: date picker, trainer exercise table, personal exercise table, status logic (Done/Not done/Pending), marked-by and time, set log drawer, empty/rest-day states.
- Out: editing marks (TRN-023/024); the log is read-only here.

**Acceptance criteria**
- AC-1 Given today, Then trainer exercise rows show Exercise, body part, target (e.g. "3 sets × 12 reps · 5 kg" or "30 min"), Sets done (e.g. "2 / 3"), Status, Marked by, Time.
- AC-2 Status: Done when saved with at least one set ticked; Pending when not marked and the date is today; Not done when not marked and the date is in the past (m1.txt 7: missed is not shown on today).
- AC-3 Marked by shows "You" when the trainer marked it and "Patient" when the patient did; if the trainer replaced the patient's marking the row shows "You" and a "Replaced the patient's entry" note.
- AC-4 Personal exercises are listed below in a separate section, each labelled "Set by patient", with status and marker; they are excluded from the trainer day summary "{done} / {total} trainer exercises".
- AC-5 The date picker disables future dates and opens on today; changing date reloads rows; a past date shows the plan as it was on that date (plan versions respected).
- AC-6 Clicking a row opens a drawer: target and done reps/kg (or duration) per set, extra sets labelled "Extra", who marked, date and time, and the history of replaced patient versions.
- AC-7 Rest day shows "Rest day · nothing assigned"; a workout day with no exercises shows "Nothing assigned for this day."; a day with no trainer exercises still shows personal exercises.
- AC-8 A "Mark exercises" shortcut shows only for dates the marking window allows (TRN-026).
- AC-9 Phone and tablet: tables become cards; the drawer is full screen on phone.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: scope service
- [ ] Audit: N/A (read)
- [ ] Notifications: N/A
- [ ] API adapter: `getPatientDay(patientId, date)`, `getMarkingHistory`
- [ ] Accessibility: drawer focus trap, status text not colour only
- [ ] Responsive: phone and tablet
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_DAY_DATE_LABEL | Date | date picker |
| TRAINER_DAY_TRAINER_TITLE | Trainer exercises | section |
| TRAINER_DAY_PERSONAL_TITLE | Personal exercises | section |
| TRAINER_DAY_SET_BY_PATIENT_TAG | Set by patient | tag |
| TRAINER_DAY_COLUMN_EXERCISE | Exercise | column |
| TRAINER_DAY_COLUMN_BODY_PART | Body part | column |
| TRAINER_DAY_COLUMN_TARGET | Target | column |
| TRAINER_DAY_COLUMN_SETS_DONE | Sets done | column |
| TRAINER_DAY_COLUMN_STATUS | Status | column |
| TRAINER_DAY_COLUMN_MARKED_BY | Marked by | column |
| TRAINER_DAY_COLUMN_TIME | Time | column |
| TRAINER_DAY_STATUS_DONE | Done | status |
| TRAINER_DAY_STATUS_NOT_DONE | Not done | status |
| TRAINER_DAY_STATUS_PENDING | Pending | status |
| TRAINER_DAY_MARKED_BY_TRAINER | You | marked by |
| TRAINER_DAY_MARKED_BY_PATIENT | Patient | marked by |
| TRAINER_DAY_REPLACED_NOTE | Replaced the patient's entry | note |
| TRAINER_DAY_PROGRESS_SUMMARY | {done} / {total} trainer exercises | summary |
| TRAINER_DAY_REST | Rest day · nothing assigned | empty |
| TRAINER_DAY_NOTHING_ASSIGNED | Nothing assigned for this day. | empty |
| TRAINER_DAY_PERSONAL_EMPTY | No personal exercises on this day. | empty |
| TRAINER_DAY_FUTURE_DISABLED_ARIA | Future dates can't be selected | picker |
| TRAINER_LOG_TITLE | {exercise} | drawer title |
| TRAINER_LOG_TARGET_LABEL | Target | drawer |
| TRAINER_LOG_DONE_LABEL | Done | drawer |
| TRAINER_LOG_COLUMN_SET | Set | drawer |
| TRAINER_LOG_COLUMN_REPS | Reps | drawer |
| TRAINER_LOG_COLUMN_WEIGHT | Weight (kg) | drawer |
| TRAINER_LOG_COLUMN_DURATION | Duration | drawer |
| TRAINER_LOG_EXTRA_TAG | Extra | drawer |
| TRAINER_LOG_MARKED_META | Marked by {who} on {date} at {time} | drawer |
| TRAINER_LOG_HISTORY_TITLE | Earlier entries | drawer |
| TRAINER_LOG_HISTORY_ITEM | {who} · {date}, {time} · {sets} sets | drawer |
| TRAINER_LOG_NOT_MARKED | Not marked yet | drawer |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-008-01 | E2E | P0 | Today: Squat 3x10 5 kg (2 sets ticked by patient), Plank 30 min unmarked | Open Today tab | Squat "2 / 3" Done "Patient" with time; Plank Pending | AC-1, AC-2 |
| TC-TRN-008-02 | Unit | P0 | Unmarked exercise on today and on yesterday | Status function | Pending; Not done | AC-2 |
| TC-TRN-008-03 | Component | P1 | Trainer replaced patient entry | Render | "You" plus replaced note | AC-3 |
| TC-TRN-008-04 | Component | P1 | 2 personal exercises, 1 marked | Render | Section after trainer rows with "Set by patient"; summary unchanged | AC-4 |
| TC-TRN-008-05 | E2E | P1 | Today 8 Dec | Open picker | 9 Dec disabled; pick 7 Dec shows 7 Dec plan | AC-5 |
| TC-TRN-008-06 | Component | P0 | Squat 3 sets + 1 extra set (reps 8, 10 kg) | Click row | Drawer lists 4 sets, 4th labelled Extra, who/when | AC-6 |
| TC-TRN-008-07 | Component | P1 | Entry replaced earlier | Open drawer | "Earlier entries" lists patient version | AC-3, AC-6 |
| TC-TRN-008-08 | E2E | P1 | Rest day; workout day with 0 exercises | Open each | "Rest day · nothing assigned"; "Nothing assigned for this day." | AC-7 |
| TC-TRN-008-09 | E2E | P1 | Window 2 days; open date 3 days ago | Check shortcut | No Mark exercises on that date | AC-8 |
| TC-TRN-008-10 | Authz | P0 | Other trainer's patient | GET day API | 404 | AC-1 |
| TC-TRN-008-11 | E2E | P1 | Viewports 375, 768 | Open and open drawer | Cards; full-screen drawer; Esc/back closes | AC-9 |
| TC-TRN-008-12 | A11y | P2 | Keyboard | Open row, Tab, Esc | Focus trapped then restored to row | AC-6 |
| TC-TRN-008-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built (read only): the Today tab reuses the shared day view (ADM-083/084): date picker with no future dates, trainer exercises with target, sets done, status and who marked, personal exercises labelled "Set by patient" and left out of the trainer summary, the set-by-set log with extra sets and earlier entries, rest day and nothing-assigned states. It opens on today's date from the ERP. This card's own wording (TRAINER_DAY_*) was not added: the shared Admin labels carry the same text.
- Not built: the **Mark exercises shortcut** (needs the marking window, TRN-026) and the "Replaced the patient's entry" note unless the shared view already shows it. Card layout on phone follows the shared view.
- Not checked in a browser or against the real ERP.
