# ADM-054 — Appointments day view by practitioner

| Field | Value |
| ----- | ----- |
| Epic | S1 Appointments list and details |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-051, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 3.4, 8 |

**Description** — Below the Appointments table, a day view shows the next 6 clinic days as chips (Today, then dates). For the chosen day one column per practitioner (Endocrinologist, Dietitian, Counsellor, Psychologist) with each appointment's time, patient and mode. Clicking an appointment opens its details (ADM-055). Online visits without a link are marked 'link pending'. Backed by `portal.scheduling.day_view` (capability `appointment.book`, so Business Admin and Clinic Admin only): `clinic` is required when the user reaches zero or several clinics, `days[]` returns up to 6 open days, cancelled visits are never returned.

Open question 8: the ERP says `day` accepts any date and falls back to today even when closed; the portal only offers the returned `days` chips, so a closed day cannot be chosen. BA to confirm that is intended (Sunday closed per FRD 4.4).

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Day chips, practitioner columns, appointment tiles, link pending marker, clinic selector, empty day. Out: Booking from a tile (ADM-057).

**Acceptance criteria**
- AC-1 Given the day view loads, Then chips for Today and the following open days (at most 6, from `days`) are shown and Today is selected.
- AC-2 Given a day is chosen, Then one column per practitioner of the clinic appears with tiles showing time, patient name and mode, ordered by time.
- AC-3 Given an online visit with `link_pending` true, Then the tile shows 'link pending'.
- AC-4 Given a tile is clicked, Then the details dialog of that appointment opens.
- AC-5 Given the user reaches several clinics, Then a clinic selector is shown and the call sends `clinic`; with one clinic it is sent implicitly.
- AC-6 Given no visits on the day, Then 'No appointments on this day' is shown under the practitioner columns.
- AC-7 Given a clinic outside the user's scope is requested, Then the server answers 403 OUT_OF_SCOPE and the UI shows the not-found state.
- AC-8 Given the user lacks `appointment.book`, Then the day view is hidden.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_DAYVIEW_TITLE | Day view | Section heading |
| ADMIN_DAYVIEW_TODAY_CHIP | Today | Day chip |
| ADMIN_DAYVIEW_CLINIC_LABEL | Clinic | Clinic selector |
| ADMIN_DAYVIEW_LINK_PENDING_BADGE | link pending | Tile |
| ADMIN_DAYVIEW_EMPTY | No appointments on this day | Empty state |
| ADMIN_DAYVIEW_DAYS_ARIA | Choose a day | Chip list aria-label |
| ADMIN_DAYVIEW_TILE_ARIA | {time}, {patient}, {mode} | Tile aria-label |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-054-01 | E2E | P0 | Clinic with visits for 3 practitioners | Open day view; pick tomorrow | Columns and tiles correct | AC-1, AC-2 |
| TC-ADM-054-02 | Component | P1 | Online visit without link | Render | 'link pending' shown | AC-3 |
| TC-ADM-054-03 | E2E | P1 | Tile shown | Click | Details dialog | AC-4 |
| TC-ADM-054-04 | Component | P2 | Multi-clinic user | Switch clinic | Refetch with clinic param | AC-5 |
| TC-ADM-054-05 | Component | P1 | Day with no visits | Select day | Empty text | AC-6 |
| TC-ADM-054-06 | Authz | P0 | Clinic id of another clinic | Call day_view | 403, not-found state | AC-7 |
| TC-ADM-054-07 | Authz | P0 | Counsellor without appointment.book | Open page | Day view hidden, API 403 | AC-8 |
| TC-ADM-054-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — The day view sits under the Appointments table, drawn only with `appointment.book`. `GET /api/appointments/day-view` calls `portal.scheduling.day_view` (clinic and day optional); an out-of-scope clinic is a 404 and the UI shows the not-found text. Day chips come from the ERP's `days` (at most 6, today shown as 'Today'); one column per practitioner (service name plus practitioner), tiles ordered by time with patient and mode, 'link pending' badge, and a tile opens the details dialog through the same `?appointment=` URL as the list. The clinic is the sidebar one when chosen, else the user's only clinic, with a selector when there are several. Empty day shows 'No appointments on this day'. Not verified in a browser.

**Progress notes (2026-12-16, guide v3)** — List rows now read `trial` and `uses` (B17) and show `uses` under the visit; `series_label` stays unused (decision 0102). TC-ADM-051-20.
