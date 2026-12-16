# ADM-035 — Patient requests list

| Field | Value |
| ----- | ----- |
| Epic | A8 Patient requests (data rights, grievances, deletion) |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: patient requests (data-rights, grievance, erasure, deletion) have no endpoint; the catalogue lists `request.work` and `request.complete_erasure` but the guide documents no ERP task id (ask the ERP team) |
| Depends on | FND-013, ADM-005, ADM-006 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 3 Patient Requests, 3.1 Request Types, 3.2 Request List |

**Description** — New screen Patients > Patient requests (nav item exists in src/nav/admin.ts, capability `request.work`: Business Admin and Clinic Admin). It collects everything the patient raises from the app's Privacy & consent and Delete account pages so the clinic can answer within 30 days (DPDP Act, 2023). Admin / Support sees requests of patients of their assigned clinics, Super-admin all clinics. Types: Access my data, Withdraw consent, Raise a grievance, Erase my data, Account deletion. Columns: Request (number such as 'PR-0012', running across all clinics), Patient (name and clinic), Type (with the grievance topic underneath for grievances), Raised (DD MMM YYYY), Reply by (raised + 30 days; for open requests 'N days left' in grey, amber when 5 days or fewer are left, 'N days overdue' in red), Status (New, In progress, Completed or Rejected, each with its own colour tag), Open. Filters: status chips Open (New and In progress), New, In progress, Completed, Rejected, All (default Open); Type dropdown All or one type. Empty state 'No requests here.' Open question 1: ERP list contract (paging, clinic filter). Open question 2: reply-by day counting uses the clinic time zone (assumed Asia/Kolkata).

**Scope** — In: list, filters, reply-by colouring, paging, empty/error, row opening. Out: Request dialog and actions (ADM-036, ADM-037), Today action queue use (ADM-004).

**Acceptance criteria**
- AC-1 Given requests exist, When the list loads, Then it shows columns Request, Patient, Type, Raised, Reply by, Status and Open, newest first, with the grievance topic under the type for grievances.
- AC-2 Given an open request, When Reply by renders, Then it shows 'N days left' in grey, in amber when 5 days or fewer remain, and 'N days overdue' in red after the date; completed/rejected requests show no countdown.
- AC-3 Given the default filter, When the list opens, Then the 'Open' chip is selected (New and In progress); chips New, In progress, Completed, Rejected, All and the Type dropdown filter the list.
- AC-4 Given no request matches, When rendered, Then it shows 'No requests here.'
- AC-5 Given an Admin of clinic A, When the list loads, Then only requests of patients of linked clinics are returned by the server; a Super-admin sees all clinics.
- AC-6 Given the user lacks `request.work`, When the route is opened, Then the guard shows the forbidden state and the server refuses the data call.
- AC-7 Given the request fails, When rendered, Then a generic error with retry is shown (no raw message).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_REQUESTS_TITLE | Patient requests | Page title |
| ADMIN_REQUESTS_COLUMN_REQUEST | Request | Column |
| ADMIN_REQUESTS_COLUMN_PATIENT | Patient | Column |
| ADMIN_REQUESTS_COLUMN_TYPE | Type | Column |
| ADMIN_REQUESTS_COLUMN_RAISED | Raised | Column |
| ADMIN_REQUESTS_COLUMN_REPLY_BY | Reply by | Column |
| ADMIN_REQUESTS_COLUMN_STATUS | Status | Column |
| ADMIN_REQUESTS_OPEN_BUTTON | Open | Row action |
| ADMIN_REQUESTS_DAYS_LEFT_LABEL | {n} days left | Reply-by text |
| ADMIN_REQUESTS_DAYS_OVERDUE_LABEL | {n} days overdue | Reply-by text |
| ADMIN_REQUESTS_TYPE_ACCESS | Access my data | Type |
| ADMIN_REQUESTS_TYPE_WITHDRAW | Withdraw consent | Type |
| ADMIN_REQUESTS_TYPE_GRIEVANCE | Raise a grievance | Type |
| ADMIN_REQUESTS_TYPE_ERASE | Erase my data | Type |
| ADMIN_REQUESTS_TYPE_DELETION | Account deletion | Type |
| ADMIN_REQUESTS_STATUS_NEW_BADGE | New | Status tag |
| ADMIN_REQUESTS_STATUS_IN_PROGRESS_BADGE | In progress | Status tag |
| ADMIN_REQUESTS_STATUS_COMPLETED_BADGE | Completed | Status tag |
| ADMIN_REQUESTS_STATUS_REJECTED_BADGE | Rejected | Status tag |
| ADMIN_REQUESTS_FILTER_OPEN_CHIP | Open | Chip |
| ADMIN_REQUESTS_FILTER_NEW_CHIP | New | Chip |
| ADMIN_REQUESTS_FILTER_IN_PROGRESS_CHIP | In progress | Chip |
| ADMIN_REQUESTS_FILTER_COMPLETED_CHIP | Completed | Chip |
| ADMIN_REQUESTS_FILTER_REJECTED_CHIP | Rejected | Chip |
| ADMIN_REQUESTS_FILTER_ALL_CHIP | All | Chip |
| ADMIN_REQUESTS_TYPE_FILTER_ARIA | Filter by type | Dropdown aria-label |
| ADMIN_REQUESTS_TYPE_FILTER_ALL | All types | Dropdown option |
| ADMIN_REQUESTS_EMPTY | No requests here. | Empty state |
| ADMIN_REQUESTS_LOAD_ERROR | We could not load requests. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-035-01 | API | P1 | 3 requests | Load | Columns and order; grievance topic under type | AC-1 |
| TC-ADM-035-02 | Unit | P0 | Today 2026-12-14; raised 2026-11-20 / 2026-11-10 / 2026-12-01 | Render | '6 days left' (amber if ≤5 else grey) / '4 days overdue' red; completed none | AC-2 |
| TC-ADM-035-03 | Component | P1 | Mixed statuses | Open page; switch chips and type | Default Open; filters work | AC-3 |
| TC-ADM-035-04 | Component | P1 | No match | Filter | 'No requests here.' | AC-4 |
| TC-ADM-035-05 | Authz | P0 | Admin of A, Super-admin | Load | Own clinics / all | AC-5 |
| TC-ADM-035-06 | Authz | P0 | No request.work | Open route; call API | Forbidden; 403 | AC-6 |
| TC-ADM-035-07 | Component | P1 | 500 | Load | Error + retry | AC-7 |
| TC-ADM-035-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Update 2026-12-16 (ERP guide v3)** — Still waiting: `profile_settings.requests` is always null.
