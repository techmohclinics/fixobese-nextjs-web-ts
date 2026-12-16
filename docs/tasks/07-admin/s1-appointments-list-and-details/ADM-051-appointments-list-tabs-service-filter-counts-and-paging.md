# ADM-051 — Appointments list: tabs, service filter, counts and paging

| Field | Value |
| ----- | ----- |
| Epic | S1 Appointments list and details |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-050, SHR-011, FND-006 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 3, 3.1 |

**Description** — Admin > Scheduling > Appointments (`/appointments`). Header button '+ Book appointment' (opens ADM-057). Tabs Upcoming, Today, Past, Cancelled each with a count; default Upcoming. Service filter All, Endocrinologist, Dietitian, Personal trainer, Counselling session, Psychologist. Admin / Support sees their clinics, Super-admin all clinics. Backed by `portal.scheduling.appointments` (`tab`, `service`, `clinic`, `page`, `page_size` 1..100 default 25) which returns `counts`, `total` and rows. The ERP sorts upcoming/today soonest first and past/cancelled latest first as the FRD asks (confirm in tests).

ERP guide vs FRD: the ERP service keys are `endocrinologist|dietitian|gym_trainer|counselling`; `psychologist` is accepted but matches nothing. The FRD and the app call the services Nutritionist and Gym trainer while the project decision is that the UI says Dietitian and Personal trainer; the filter options below use the UI names (Open question 3: BA to confirm that staff screens use Dietitian / Personal trainer for these services too). Open question 4: is the Psychologist option shown at all while the ERP returns nothing for it?

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Tabs with counts, service filter, clinic filter (Super-admin and multi-clinic users), paging, loading/empty/error states, URL state for tab and service. Out: Row cells (ADM-052), banner (ADM-053), day view (ADM-054), details (ADM-055).

**Acceptance criteria**
- AC-1 Given the page opens, Then the tab 'Upcoming' is active and each tab shows its count from `counts`.
- AC-2 Given the user selects the tab Today, Past or Cancelled, Then rows of that tab load, the URL keeps the tab, and Upcoming/Today are ordered soonest first while Past/Cancelled are latest first.
- AC-3 Given the service filter is set to Endocrinologist, Dietitian, Personal trainer or Counselling session, Then only that service is listed; All shows every service.
- AC-4 Given the user has several clinics (or is Super-admin), Then a clinic filter is shown; given exactly one clinic, Then no clinic filter is shown.
- AC-5 Given more than 25 rows, Then paging uses `page` and `page_size` and shows the total from the response.
- AC-6 Given a tab has no rows, Then the empty state 'No appointments in this tab' is shown.
- AC-7 Given the user lacks `appointment.view`, Then the menu item is hidden and a direct visit shows the forbidden state; the server rejects the call.
- AC-8 Given the ERP call fails, Then the shared error state with 'Try again' is shown and the tab counts keep their last values.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_APPOINTMENTS_TITLE | Appointments | Page title |
| ADMIN_APPOINTMENTS_BOOK_BUTTON | + Book appointment | Header button |
| ADMIN_APPOINTMENTS_TAB_UPCOMING | Upcoming | Tab |
| ADMIN_APPOINTMENTS_TAB_TODAY | Today | Tab |
| ADMIN_APPOINTMENTS_TAB_PAST | Past | Tab |
| ADMIN_APPOINTMENTS_TAB_CANCELLED | Cancelled | Tab |
| ADMIN_APPOINTMENTS_SERVICE_LABEL | Service | Filter |
| ADMIN_APPOINTMENTS_SERVICE_ALL | All | Filter option |
| ADMIN_APPOINTMENTS_SERVICE_ENDOCRINOLOGIST | Endocrinologist | Filter option |
| ADMIN_APPOINTMENTS_SERVICE_NUTRITIONIST | Dietitian | Filter option |
| ADMIN_APPOINTMENTS_SERVICE_TRAINER | Personal trainer | Filter option |
| ADMIN_APPOINTMENTS_SERVICE_COUNSELLING | Counselling session | Filter option |
| ADMIN_APPOINTMENTS_SERVICE_PSYCHOLOGIST | Psychologist | Filter option |
| ADMIN_APPOINTMENTS_CLINIC_LABEL | Clinic | Clinic filter |
| ADMIN_APPOINTMENTS_EMPTY | No appointments in this tab | Empty state |
| ADMIN_APPOINTMENTS_TABS_ARIA | Appointment tabs | Tab list aria-label |
| existing: COMMON_BUTTON_TRY_AGAIN | (existing value) | Error state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-051-01 | E2E | P0 | Admin with 3 appointments in each tab | Open Appointments; switch tabs | Counts match; default Upcoming; order as FRD | AC-1, AC-2 |
| TC-ADM-051-02 | Component | P1 | Mixed services | Pick each service option | Only that service listed | AC-3 |
| TC-ADM-051-03 | Component | P1 | Admin with 1 clinic vs Super-admin | Open page as each | Clinic filter hidden / shown | AC-4 |
| TC-ADM-051-04 | API | P1 | 60 upcoming rows | Go to page 2 | Rows 26-50 and total 60 | AC-5 |
| TC-ADM-051-05 | Component | P1 | Tab with zero rows | Open Cancelled | Empty state text | AC-6 |
| TC-ADM-051-06 | Authz | P0 | User without appointment.view | Open URL; replay API call | Forbidden state; 403 from server | AC-7 |
| TC-ADM-051-07 | Component | P1 | API fails | Open page | Error state with Try again; counts retained | AC-8 |
| TC-ADM-051-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — Appointments page at `/appointments` (Scheduling menu item, `appointment.view`), from `scheduling.appointments` through `GET /api/appointments?tab&service&clinic&page&pageSize` (a page size over 100 is cut to the ERP's limit; a bad service is 422). Tabs Upcoming / Today / Past / Cancelled with the ERP's counts (kept when a later load fails), service filter (All, Endocrinologist, Dietitian, Personal trainer, Counselling session), server paging, tab and service in the URL, empty state and Try again. The search box of the shared list is hidden (`hideSearch`) because the ERP has no search here. The clinic is the one chosen in the sidebar (all clinics when none), so there is no second clinic filter on the page. The Psychologist option is not shown (the ERP matches nothing for it, open question 4). '+ Book appointment' shows with `appointment.book` and opens the ADM-057 dialog. Not checked in a browser.
