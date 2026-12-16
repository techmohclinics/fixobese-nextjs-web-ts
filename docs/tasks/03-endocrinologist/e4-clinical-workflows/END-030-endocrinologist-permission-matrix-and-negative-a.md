# END-030 — Endocrinologist permission matrix and negative-action tests

| Field | Value |
| ----- | ----- |
| Epic | E4 Clinical workflows |
| Portal | Endocrinologist |
| Type | Task (test suite) |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (runs against stubs and later the sandbox) |
| Depends on | END-001..END-028 as they land |
| FRD reference | Endocrinologist.txt 11, 3.2, 4.2, 4.5, 4.6, 4.12, 4.13, 9; DEVELOPMENT_PLAN 2, 8 (Authorization), 6 |

**Description** — A single authoritative role/permission matrix for the Endocrinologist and automated tests that prove each "can" works and each "cannot" is refused by the server (not just hidden), including direct URL access and replayed requests, clinic isolation and cross-role access.

**Scope** — In: matrix document, API/Authz tests, UI absence tests, scope isolation, denial audit where supported. Out: other roles' matrices (DIE/TRN suites).

**Permission matrix**

| Capability | Endocrinologist | Expected server result when disallowed |
| ---------- | --------------- | -------------------------------------- |
| View patients, details, consultations, records, labs, OASIS, wellbeing, medicines, activity (own clinics) | Yes | Other clinic: 404 (no existence leak) |
| Create prescription (+ note, attachment) | Yes | n/a |
| Create referral, comment, body-fat/muscle reading, package assignment | Yes | n/a |
| Update consultation status (Mark attended), flag (Mark actioned) | Yes | Future visit / other clinic: 4xx |
| Create/update master records: Medications, Dosage forms, Prescription dosage, Prescription duration, Lab tests; archive; delete unused | Yes | In-use delete: conflict |
| Add patients, edit demographics, mark active/inactive, assign care team | No | 403 |
| Book, move, cancel visits; practitioner schedules; add/edit online links | No | 403 |
| Edit OASIS answers; enter lab values; enter Fittr step-6 values | No | 403 |
| Manage practitioners, departments, appointment types, document types, body composition, complications, exercises, diet templates | No | 403 |
| Manage staff or clinics | No | 403 |
| Create/edit exercise plans, mark exercises, change Medicine slots or Medication settings | No | 403 |
| Create/edit/delete packages, change package end date | No | 403 |
| Edit or delete an issued prescription | No (immutable) | 405/403 |
| Finance, payment, billing | Not present | 404 |
| Access Dietitian/Personal trainer portal routes | No | 403 |

**Acceptance criteria**
- AC-1 Given each "No" row, When the request is replayed with a valid Endocrinologist session, Then the server returns the disallowed result and no data changes; the corresponding UI control does not exist.
- AC-2 Given each "Yes" row for an in-scope patient, Then the request succeeds; for an out-of-scope patient it returns 404 with the same body as an unknown id.
- AC-3 Given direct URL access to a forbidden screen (for example /masters/practitioners, /patients/new, /plans/builder), Then the route guard shows forbidden/not-found and issues no data request.
- AC-4 Given a deactivated Endocrinologist, a wrong-role account or an expired session, Then every call fails (401/403) and the UI returns to sign-in with the correct message.
- AC-5 Given clinic isolation, Then an endocrinologist with Clinic A cannot list, read, prescribe, flag-action, refer or assign package for a Clinic B patient through any endpoint or search (including patient id enumeration timing: same status and size).
- AC-6 Given care-team reassignment or clinic change during an open page, Then the next request is re-authorised (see END-008 AC-9).
- AC-7 Given denied sensitive writes, Then they are audited where supported (user, role, action, record type, result; no payload) — verified against the sandbox.
- AC-8 Given other roles, Then Dietitian and Personal trainer tokens cannot call Endocrinologist-only endpoints (issue prescription, flags action, referral, masters write, reading, package assign).
- AC-9 Given the matrix, Then it is stored as a typed fixture consumed by tests so adding an endpoint without a matrix row fails CI.

**Checklist** — [ ] Dev (matrix fixture + harness)  [ ] Labels (denial states reuse ERR_FORBIDDEN/ERR_NOT_FOUND; no new strings)  [ ] Authorization (the task)  [ ] Audit  [ ] Notifications (n/a)  [ ] API adapter (uses END-029)  [ ] Accessibility (n/a)  [ ] Responsive (n/a)  [ ] Tests written  [ ] Docs

**UI labels** — none introduced; existing ERR_FORBIDDEN, ERR_NOT_FOUND, AUTH_* session messages.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-030-01 | Authz | P0 | Endocrinologist session | POST patient; PUT demographics; PUT active status; PUT care team | 403 each; DB unchanged | AC-1 |
| TC-END-030-02 | Authz | P0 | Same | POST/PUT/DELETE visit, schedule, online link | 403 each | AC-1 |
| TC-END-030-03 | Authz | P0 | Same | PUT OASIS answer; POST lab value; POST Fittr values | 403 each | AC-1 |
| TC-END-030-04 | Authz | P0 | Same | Write practitioners, departments, appointment types, document types, body composition, complications, exercises, diet templates | 403 each | AC-1 |
| TC-END-030-05 | Authz | P0 | Same | Create staff, create clinic | 403 | AC-1 |
| TC-END-030-06 | Authz | P0 | Same | Create plan; mark exercise; change Medicine slots; change Medication settings | 403 each | AC-1 |
| TC-END-030-07 | Authz | P0 | Same | Create/edit/delete package; change end date; assign package from other clinic | 403 / rejected | AC-1 |
| TC-END-030-08 | Authz | P0 | Issued RX-2026-0001 | PUT/PATCH/DELETE | 405/403 | AC-1 |
| TC-END-030-09 | Authz | P0 | Same | GET /billing, /payments | 404 | AC-1 |
| TC-END-030-10 | Authz | P0 | In-scope vs out-of-scope patient | Run every "Yes" call for both | Success vs identical 404 | AC-2, AC-5 |
| TC-END-030-11 | E2E | P0 | Signed in | Open /masters/practitioners, /patients/new, /plans/builder | Guard state; no data request | AC-3 |
| TC-END-030-12 | Authz | P0 | Deactivated, Dietitian-on-Endo-portal, expired session | Call APIs | 401/403; correct messages on sign-in | AC-4 |
| TC-END-030-13 | Authz | P0 | Clinic A endocrinologist | Probe Clinic B patient via list, search, direct id, prescribe, flag action, referral | No data; identical status/size to unknown ids | AC-5 |
| TC-END-030-14 | API | P1 | Reassign clinic mid-session | Next request | Re-authorised; new scope | AC-6 |
| TC-END-030-15 | API | P1 | Denied write | Check audit | Row with user, role, action, result; no payload | AC-7 |
| TC-END-030-16 | Authz | P0 | Dietitian and Trainer tokens | Call Endocrinologist-only endpoints | 403 | AC-8 |
| TC-END-030-17 | Unit | P1 | New endpoint without matrix row | Run CI check | Fails | AC-9 |
| TC-END-030-18 | Component | P1 | Endocrinologist UI | Search DOM | No '+ Add patient', no schedule/OASIS/lab/plan/package-CRUD controls | AC-1 |

**Progress notes (2026-12-16)** — Test suite `src/lib/endocrinologist-permissions.test.ts`, no product code. Uses the capabilities the ERP guide gives the role by default and proves: the Endocrinologist's own screens open; other roles' screens (appointments, packages, diet templates, macro targets, counselling, online links, Staff & clinics) do not and their menu items are absent; Add patient needs `patient.create`, which the role lacks; the 'No' writes (assign trainer, meeting link, add call-back, save diet template) come back as a generic 403 with none of the ERP's wording; a patient outside the clinics answers exactly like an unknown one on overview, medicines and records; an in-use master delete is 409; no prescription route exports PUT, PATCH or DELETE; no session is 401. Not covered: the ERP-side refusals themselves (the portal passes them on), deactivated accounts, and the denial audit (the ERP returns no actor, see PENDING).
