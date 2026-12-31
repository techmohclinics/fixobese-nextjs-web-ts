# TRN-004 — Today list

| Field | Value |
| ----- | ----- |
| Epic | T2 Today and alerts |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none (uses TRN-030 stub) |
| Depends on | TRN-002, TRN-027, TRN-030, FND-004, FND-005 (ring) |
| FRD reference | Gym_Trainer.txt 2.2; m1.txt 2.3 (ring colours); DEVELOPMENT_PLAN 5.C.1, 5.C.9 |

**Description** — The landing page. Lists assigned patients at authorized clinics who have trainer exercises planned today or a session booked today (FRD 2.2); a rest-day patient appears only when a session is booked, with Day focus "Rest day". Six columns as in the FRD.

**Scope**
- In: table/cards, ring component with colour rules, plan badge, Session today tag with time, row actions Mark exercises and Open, empty state, loading and error states, refresh on focus.
- Out: alerts panel (TRN-005), marking screen (TRN-023), workout page (TRN-007).

**Acceptance criteria**
- AC-1 Given trainer T has 3 assigned patients with exercises today and 1 with a session today only, Then Today lists 4 rows; a patient with neither is not listed.
- AC-2 Given a row, Then Patient shows name, age and gender (e.g. "Anita Rao, 42, Female") and, when a session is booked, a tag "Session today" with the time (e.g. "Session today · 6:30 PM").
- AC-3 Given today's plan day is a workout with focus "Lower body & core", Then Day focus shows that text; given a rest day it shows "Rest day".
- AC-4 Given 2 of 4 trainer exercises are done, Then Progress shows "2 / 4" and a ring with 50% in yellow; 0 of 4 shows grey 0%; 4 of 4 shows blue 100%; personal exercises are not counted.
- AC-5 Given a patient's plan status, Then Plan shows exactly one of Active, Ending soon, Finished, No plan.
- AC-6 Given "Mark exercises" is activated, Then the marking screen opens for that patient and today; "Open" opens the patient's workout page.
- AC-7 Given no patient qualifies, Then the page shows "Nothing planned for today."
- AC-8 Given a session-only patient with no plan, Then Progress shows "0 / 0" replaced by a dash and the ring is hidden; Mark exercises is disabled with an explanation tooltip.
- AC-9 Given the page is viewed at 375 px and 768 px, Then rows become cards with all six data points and both actions reachable; no horizontal scroll.
- AC-10 Given the API fails, Then an error state with Retry appears; loading shows skeleton rows.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: list from scope service only
- [ ] Audit: N/A (read)
- [ ] Notifications: N/A
- [ ] API adapter: `getTodayList(date)` in TRN-030 stub
- [ ] Accessibility: table semantics, ring has text alternative "50 percent"
- [ ] Responsive: phone and tablet card layout
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_TODAY_TITLE | Today | page heading |
| TRAINER_TODAY_COLUMN_PATIENT | Patient | column |
| TRAINER_TODAY_COLUMN_DAY_FOCUS | Day focus | column |
| TRAINER_TODAY_COLUMN_PROGRESS | Progress | column |
| TRAINER_TODAY_COLUMN_PLAN | Plan | column |
| TRAINER_TODAY_COLUMN_MARK | Mark exercises | column / button |
| TRAINER_TODAY_COLUMN_OPEN | Open | column / button |
| TRAINER_TODAY_SESSION_TAG | Session today · {time} | tag |
| TRAINER_TODAY_REST_DAY | Rest day | day focus |
| TRAINER_TODAY_PROGRESS_TEXT | {done} / {total} | progress |
| TRAINER_TODAY_PROGRESS_ARIA | {percent} percent, {done} of {total} exercises done | ring alt text |
| TRAINER_TODAY_PATIENT_META | {name}, {age}, {gender} | patient cell |
| TRAINER_TODAY_MARK_DISABLED_ARIA | No exercises are planned for this patient today. | disabled hint |
| TRAINER_TODAY_EMPTY | Nothing planned for today. | empty state |
| TRAINER_TODAY_ERROR | We couldn't load today's patients. | error state |
| TRAINER_PLAN_STATUS_ACTIVE / _ENDING_SOON / _FINISHED / _NONE / _DRAFT | Active / Ending soon / Finished / No plan / Draft | badges (owned here) |
| existing: COMMON_BUTTON_TRY_AGAIN, COMMON_LOADING_* | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-004-01 | E2E | P0 | T has A (4 exercises), B (rest day + session 18:30), C (nothing), D (2 exercises) | Open Today | Rows A, B, D only | AC-1 |
| TC-TRN-004-02 | Component | P1 | A is 42 F with session 18:30 | Render | "Anita Rao, 42, Female"; tag "Session today · 6:30 PM" | AC-2 |
| TC-TRN-004-03 | Component | P1 | Focus "Lower body & core"; rest day | Render both | Shows focus text; "Rest day" | AC-3 |
| TC-TRN-004-04 | Unit | P0 | 0/4, 1/4, 2/4, 3/4, 4/4 | Ring colour | grey 0%, yellow 25/50/75, blue 100% | AC-4 |
| TC-TRN-004-05 | Unit | P1 | 1 of 3 done = 33.3% | Ring | Shows 33 yellow | AC-4 |
| TC-TRN-004-06 | Component | P1 | Four statuses | Render | Each badge text correct, one per row | AC-5 |
| TC-TRN-004-07 | E2E | P0 | Row A | Click Mark exercises; go back; click Open | Marking screen for A today; workout page for A | AC-6 |
| TC-TRN-004-08 | E2E | P1 | Nobody planned | Open Today | "Nothing planned for today." | AC-7 |
| TC-TRN-004-09 | Component | P1 | Session-only patient | Render | Ring hidden, dash shown, Mark exercises disabled | AC-8 |
| TC-TRN-004-10 | E2E | P1 | Viewports 375x667 and 768x1024 | Open Today | Cards, no horizontal scroll, both actions visible and >= 44 px | AC-9 |
| TC-TRN-004-11 | Component | P1 | API 500 then 200 | Open, click Retry | Error then rows | AC-10 |
| TC-TRN-004-12 | Authz | P0 | Unassigned patient with a session today | Open Today | Not listed; total unchanged | AC-1 |
| TC-TRN-004-13 | A11y | P2 | Screen reader | Inspect ring and table | Ring reads "50 percent, 2 of 4 exercises done"; header cells have scope | AC-4 |
| TC-TRN-004-LBL | Unit | P1 | none | Label check | Keys exist; no hard-coded text | all |

## Progress (2026-12-24)
- Built: the Personal trainer's landing page (`/home`) with the Today list from the ERP's `portal.trainer.trainer_today` (capability `trainer_home.view`). Six data points per row: patient as "Name, age, gender", day focus, "2 / 4" with a ring, plan badge, and Mark exercises and Open. The ERP picks the patients and does the counting and ring colour (grey 0, yellow 1 to 99, blue 100). The page looks again when it is shown after being hidden. Loading, empty and error (with Try again) states. Rows stack as cards on a phone, with 44 px links. Tests TC-TRN-004-02, 04, 06, 07, 08, 11, 14, 20, 21.
- Not built, and why: **Session today** tag, the session-only patient rows (AC-1, 2, 8) and the rest day row: the ERP lists only patients with trainer exercises today and says Session today waits for the session feature (case E2, not built). Rest-day rows are left out by the ERP. These need an ERP answer (added to the open ERP questions as question 50).
- **Mark exercises** opens the patient's Activity tab for now, because the marking screen is TRN-023 (not built).
- Not checked in a browser or against the real ERP.
