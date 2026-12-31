# Web go-live checklist for dev (2026-12-23)

Scope: the web portals only (mobile, ERP, DevOps are tracked elsewhere). Built from `TRACKER.md` and `ERP-API-V5-IMPACT.md`. "Built" means finished and tested in our code and waiting for review. Nothing is marked QA or UAT, and nothing has been run against the real dev ERP.

## 1. Your P0 to P2 list, web side

| Item | Web status |
|---|---|
| Environments, CI/CD, monitoring, backups | Not ours (DevOps). |
| ERPNext setup, roles, clinic scoping | ERP team. Our branding (MOH Clinics) is done. |
| Staff sign-in, 2-step code, forgot password, invite | Built (FND-007 to 010). ERP answers of 23 Dec applied. |
| Session lifecycle (idle timeout, keep-signed-in, revocation) Built (FND-011, 2026-12-23). Still to check by hand: keep-signed-in across a browser restart. Audit entries are the ERP's. |
| App API layer | ERP team. Our client, error format and submit safety are built (FND-001, 017). |
| Notifications: bell inbox | Built (FND-014), with links to patients. Some ERP events are missing (section 3). |
| Files and audit log | Portal parts built. Audit entries in Comments & Activity wait on ERP B34 (ADM-049). |
| Shell and design system | Built (FND-004 to 006, 013, 016). |
| Shared Patient Details | Mostly built. SHR-012 (scope-lost signal) is open; SHR-011 is to do (see section 2). |
| Records (web) | Built. Notifications and audit (ADM-120) wait on the ERP. |
| Admin booking screens | Built, including the booking wizard on the real ERP lists (guide v5 W1). |
| Practitioner consultations | Built (Endocrinologist Consultations with `uses`). |
| Call-back, counselling, packages (web) | Built. Clinic notifications for them (ADM-071) wait on the ERP. |

## 2. Must finish before going live (ours)

- [x] **FND-011** Session lifecycle (built 2026-12-23; do the browser-restart check on dev).
- [x] **END-013** Prescribe screen shell and **END-017** validation messages (built 2026-12-23). Message wording approved 2026-12-23 (`docs/tasks/CLINICAL-SIGNOFF-PRESCRIBE-WORDING.md`). End-date convention (OD-new-15) confirmed 2026-12-23: inclusive, end = start + days - 1. Still open: the strength/unit comparison rule (END-015).
- [x] **SHR-012** scope isolation tests (25 fixture tests, "scope lost" signal built 2026-12-23). Still needed: the run against the real dev ERP.
- [x] **SHR-011 / END-029** data adapters: checked against the code and closed on 2026-12-23. The fixture adapter was dropped by decision; the real-ERP run is still to do.
- [x] **ADM-010** Mark patient active/inactive (built 2026-12-23; the ERP guide says the flag only drives lists and filters).
- [ ] **ADM-097 to 099** journey and authorization suites (in progress).
- [ ] Run the **full test suite** once (last full run was before the booking, W3, W13, W6 and reset-link changes).
- [ ] Run the **client/server import check** and a real **smoke test on dev** (sign-in, 2-step, My Patients, patient details, booking, prescribe, notifications).
- [x] Endocrinologist Activity tab: five sub-tabs built 2026-12-23 (Progress shows "not available yet": the ERP has no data for it).
- [x] Decided 2026-12-23: the Endocrinologist keeps the "Profile & settings" tab (no change needed).

## 3. Waiting on the ERP (re-checked against guide v5)

Likely stale in the tracker (v5 delivered the endpoints): update the status after review.

| Task | Why it may be done now |
|---|---|
| ADM-059 doctor step | v5 W1 gives `portal.scheduling.practitioners` with `next_free`. Built. |
| ADM-069 book counselling from a call-back | v5 W1 gives the counsellor list and appointment types. Built. |
| ADM-061 free-slot strip | Not confirmed: `next_free` is a day, not a slot list. Check B36. |

Still waiting (v5 does not answer them):

| Task | Needs |
|---|---|
| ADM-028 | OASIS status and onboarding link on counselling sessions. |
| ADM-035 to 037 | Patient requests (data rights, grievance, erasure, deletion): no endpoint. |
| ADM-038 to 041 | Clinic details, reminder rules, messages to patients, resources and videos: no endpoint. |
| ADM-074 | Practitioner and appointment-type masters endpoint. |
| ADM-085, 091 | Trainer plan editing (B21), activity alerts (OD-9, B19 to B28). |
| ADM-101 | BA decision on Admin issuing prescriptions. |
| ADM-104, 120, 139, ADM-071, END-028 | Notification events: prescription issued, medicine stopped, document uploaded, no food log for 3 days, call-back / booking / change / cancel, Endocrinologist feed. |
| ADM-121 | Patient-deleted uploads (C29). |
| END-021 | Patient push contract (OD-9, OD-11). |
| ADM-073, 090 | BA: screens not described in the FRD. |

Other open ERP items: capability code per Endocrinologist page, PDF generation, sign-in placeholder email domain (question 47, with Dhruv), and the invite and reset email text still saying "FIXOBESE".

## 4. Not in your P0 to P2 list

- Dietitian portal: mostly blocked or to do.
- Personal Trainer portal: mostly backlog.
- Hardening and release (module 06): mostly backlog.
- Optional: tighten API parsers from the OpenAPI files (W10).

## 5. Suggested go-live cut

- **Must have:** section 2, plus Foundation, Shared Patient, Endocrinologist and the built Admin screens.
- **Can ship without:** every item in section 3 whose screen already hides behind "no endpoint" (patient requests, clinic details, resources, messages).
- **Ship with a known gap:** missing notification events, so those bell entries will not appear until the ERP sends them.
