# ADM-001 — Today header, patient search and quick actions

| Field | Value |
| ----- | ----- |
| Epic | A1 Today and home |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | FND-006, FND-012, FND-013, SHR-011, ADM-005 |
| FRD reference | No FRD section covers the Today dashboard; source is the Figma 'Admin home' design and src/nav/admin.ts (see Open question) |

**Description** — Top of the Admin 'Today' home (`/home`). Header 'Today at <city>', today's date, a patient search box and two quick-action buttons (Book appointment, New patient). Search uses `portal.patient.patients` (`search`, max 140 characters, contains on id or name) and opens the shared patient details (SHR-002). Buttons are drawn only when `me.capabilities` holds `appointment.book` / `patient.create`; the booking dialog itself is in the Appointment Booking FRD (see ADM-057, other FRD) and the new-patient form is ADM-011. Open question 1: the FRDs and the ERP guide do not say how the city is chosen when an Admin is linked to several clinics, nor for the Super-admin (all clinics). Assumption until answered: one linked clinic shows its city; several linked clinics or Super-admin show a clinic selector from ADM-006 and the header follows the selection. Open question 2: the Figma header is not backed by an FRD section; BA to confirm the wording.

**Scope** — In: header, date in clinic time (Asia/Kolkata), debounced patient search with result list, capability-gated buttons, loading/error/empty states. Out: KPI strip (ADM-002), schedule (ADM-003), action queue (ADM-004), booking flow and new-patient form themselves.

**Acceptance criteria**
- AC-1 Given a signed-in Admin linked to one clinic, When `/home` opens, Then the header reads 'Today at <city of that clinic>' and the date of today in clinic time.
- AC-2 Given the search box, When the user types at least 2 characters, Then after a short debounce `portal.patient.patients` is called with `search` and the matching patients (name, FXO-NNNN id) are listed; more than 140 characters are not sent.
- AC-3 Given a result is chosen, When the user presses Enter or clicks it, Then the shared patient details (SHR-002) opens; a patient outside the user's scope never appears because the server returns only scoped rows.
- AC-4 Given no match, When the search finishes, Then the list shows 'No patients match these filters.' (existing: PATIENT_LIST_EMPTY).
- AC-5 Given `me.capabilities` without `patient.create`, When the page renders, Then the 'New patient' button is not drawn; without `appointment.book` the 'Book appointment' button is not drawn (the server still refuses the actions).
- AC-6 Given `portal.patient.patients` fails (5xx or network), When the search is used, Then an error line with a retry action is shown, no raw backend message is displayed and the page does not crash.
- AC-7 Given the user presses 'New patient', When the button is activated, Then the user goes to the Add patient form (ADM-011); 'Book appointment' goes to the booking screen of the Appointment Booking FRD.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_TODAY_TITLE | Today at {city} | Page header |
| ADMIN_TODAY_DATE_LABEL | {date} | Date under the header |
| ADMIN_TODAY_SEARCH_PLACEHOLDER | Search patient by ID or name | Search input |
| ADMIN_TODAY_SEARCH_ARIA | Search patients | Search input aria-label |
| ADMIN_TODAY_SEARCH_ERROR | We could not search patients. Try again. | Search error line |
| ADMIN_TODAY_BOOK_BUTTON | Book appointment | Quick action |
| ADMIN_TODAY_NEW_PATIENT_BUTTON | New patient | Quick action |
| existing: PATIENT_LIST_EMPTY | No patients match these filters. | Search empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-001-01 | E2E | P1 | Admin of one clinic (Surat) | Open /home | Header 'Today at Surat' and today's date | AC-1 |
| TC-ADM-001-02 | Component | P1 | Mock patients endpoint | Type 'FXO-00' and 'sha' | Debounced calls with `search`; results listed; 141 chars blocked | AC-2 |
| TC-ADM-001-03 | E2E | P1 | Result list | Click a result | Patient details opens | AC-3 |
| TC-ADM-001-04 | Component | P2 | Endpoint returns empty rows | Search 'zzzz' | 'No patients match these filters.' | AC-4 |
| TC-ADM-001-05 | Authz | P0 | User without patient.create / appointment.book | Open /home | Neither button drawn; direct POST to create is refused 403 by server | AC-5 |
| TC-ADM-001-06 | Component | P1 | Endpoint returns 503 | Search | Retry error line, no raw message, page stays usable | AC-6 |
| TC-ADM-001-07 | E2E | P2 | Admin with both capabilities | Click New patient; click Book appointment | Add patient form; booking screen | AC-7 |
| TC-ADM-001-08 | API | P0 | Patient of another clinic exists | Search its name as Admin of clinic A | Not returned (server scope) | AC-3 |
| TC-ADM-001-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-16)** — `/home` for the Admin portal now shows the Today screen (other roles keep their start). Header 'Today at <clinic>' with today's date in clinic time; when the sidebar is on all clinics it reads 'Today'. The ERP gives no city for a clinic, so the clinic name is used (open question 1 still open for the wording). Patient search starts at 2 characters, waits 300 ms, sends at most 140, lists matches (name and id) as links to the patient, opens the first match on Enter, shows 'No patients match these filters.' and, on failure, our own line with Try again. The server's scope applies (it uses the existing `/api/patients` search). 'Book appointment' (opens the booking dialog) and 'New patient' (goes to `/patients/new`) are drawn only with `appointment.book` and `patient.create`. KPI strip and action queue are ADM-002 and ADM-004.

**Update 2026-12-18 (ERP guide v4)** — The header reads 'Today at {city}' from the clinic's `city` in `portal.me.get` (the clinic name when there is none). Test TC-ADM-001-12.
