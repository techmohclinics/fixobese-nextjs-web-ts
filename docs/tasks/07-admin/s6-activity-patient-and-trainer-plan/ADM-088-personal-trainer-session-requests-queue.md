# ADM-088 — Personal trainer session requests queue

| Field | Value |
| ----- | ----- |
| Epic | S6 Patient activity, trainer and plan on behalf |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B29 (session-request queue not built) |
| Depends on | FND-014, ADM-081, SHR-011 |
| FRD reference | FRD_Fixobese_Admin_Activity_Exercise_docx.txt 4, 4.2, 7.1 |

**Description** — Tapping 'Book a personal trainer session' in the app creates a request for the clinic (ongoing trainer sessions are not booked by the patient). The queue lists requests: Patient, clinic, assigned trainer, plan status, requested on, status (New, Contacted, Session booked, Closed). Empty state 'No pending personal trainer requests.' (UI wording: personal trainer). Staff alert: the request appears in the portal notification feed ('Request queue').

Open question 47: where does the queue live in the Admin menu? The Figma sidebar has 'Patient requests' (data-rights/other requests), 'Personal trainers' and 'Flags'; FRD 4.2 does not say. Proposal: a tab 'Personal trainer sessions' on Patient requests. Open question 48: the exact endpoint and statuses are not in the ERP guide (B29).

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: List, filters by status and clinic, paging, notification link, scope. Out: Row actions (ADM-089).

**Acceptance criteria**
- AC-1 Given the queue opens, Then requests are listed newest first with Patient, Clinic, Personal trainer, Plan status, Requested on and Status.
- AC-2 Given the status filter (New, Contacted, Session booked, Closed), Then only those are listed; the default shows open ones (New and Contacted).
- AC-3 Given no requests, Then 'No pending personal trainer requests.' is shown.
- AC-4 Given a new request arrives, Then a notification appears in the feed and opens the queue.
- AC-5 Given a patient name, Then it links to that patient's Activity tab.
- AC-6 Given a user without the queue capability (to be defined by the ERP) or another clinic's request, Then the server returns 403 and nothing is shown.
- AC-7 Given the ERP fails, Then the shared error state with 'Try again' is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_TRAINER_REQUESTS_TITLE | Personal trainer session requests | Page/tab title |
| ADMIN_TRAINER_REQUESTS_COLUMN_PATIENT | Patient | Column |
| ADMIN_TRAINER_REQUESTS_COLUMN_CLINIC | Clinic | Column |
| ADMIN_TRAINER_REQUESTS_COLUMN_TRAINER | Personal trainer | Column |
| ADMIN_TRAINER_REQUESTS_COLUMN_PLAN | Plan status | Column |
| ADMIN_TRAINER_REQUESTS_COLUMN_REQUESTED | Requested on | Column |
| ADMIN_TRAINER_REQUESTS_COLUMN_STATUS | Status | Column |
| ADMIN_TRAINER_REQUESTS_STATUS_NEW | New | Chip |
| ADMIN_TRAINER_REQUESTS_STATUS_CONTACTED | Contacted | Chip |
| ADMIN_TRAINER_REQUESTS_STATUS_BOOKED | Session booked | Chip |
| ADMIN_TRAINER_REQUESTS_STATUS_CLOSED | Closed | Chip |
| ADMIN_TRAINER_REQUESTS_EMPTY | No pending personal trainer requests. | Empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-088-01 | E2E | P0 | 3 requests | Open queue | Newest first; all columns | AC-1 |
| TC-ADM-088-02 | API | P1 | Filter Closed | Select | Server filter | AC-2 |
| TC-ADM-088-03 | Component | P1 | None | Open | Empty text | AC-3 |
| TC-ADM-088-04 | E2E | P2 | New request event | Open notification | Queue opens | AC-4 |
| TC-ADM-088-05 | Component | P2 | Row | Click patient | Activity tab opens | AC-5 |
| TC-ADM-088-06 | Authz | P0 | Foreign clinic request; missing capability | Call | 403 | AC-6 |
| TC-ADM-088-07 | Component | P1 | ERP 500 | Open | Error state | AC-7 |
| TC-ADM-088-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `session_requests` (B29). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — The queue is built on `portal.session_requests.session_requests` (B29): newest first, default filter Open (New and Contacted), status filter and paging sent to the ERP, the New count in the title, patient name links to the Activity tab, menu item under Patients drawn by `session_request.work`. Plan status shows what the ERP sends (always No plan until B25).

**Update 2026-12-18 (ERP guide v4)** — The Clinic column shows `clinic_name` (falls back to the id with an older server). Test TC-ADM-088-12.
