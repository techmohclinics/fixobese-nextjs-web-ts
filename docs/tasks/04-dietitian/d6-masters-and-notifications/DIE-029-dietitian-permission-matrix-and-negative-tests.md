# DIE-029 — Dietitian permission matrix and negative tests

| Field | Value |
| ----- | ----- |
| Epic | D6 Masters and notifications |
| Portal | Dietitian |
| Type | Task |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none (DIE-028 not built; ERP side items need the real ERP) |
| Depends on | DIE-001..DIE-028, FND-012, HRD authz suite |
| FRD reference | Dietitian.txt 12, 1, 5.1, 5.2, 6.2 |

**Description** — A documented role-permission matrix and an automated negative-test suite proving, at API level (not only UI), what the Dietitian can and cannot do.

**Permission matrix (expected)**

| Area | View | Create | Update | Delete |
| ---- | ---- | ------ | ------ | ------ |
| Patients in care team (details, records, OASIS, labs, wellbeing, adherence, food logs) | Yes | — | — | — |
| Prescriptions | Yes (view only) | No | No | No |
| Comments | Yes | Yes | No | No |
| Macro targets | Yes | Yes (consult patients) | Yes (new effective record) | No |
| Diet plans | Yes | Yes (consult patients) | Yes (draft, publish, new version) | No |
| Diet templates | Yes | Yes | Yes | Yes |
| Consultation status | Yes (own visits) | — | Mark attended (today/past) | — |
| Patient admin (add, demographics, status, care team) | — | No | No | No |
| Scheduling (book, move, cancel, practitioner schedule, online links) | — | No | No | No |
| Patient data entry (OASIS, labs, food logs) | — | No | No | No |
| Other masters, staff, clinics | No | No | No | No |
| Finance, payment, billing, packages | No (feature absent) | No | No | No |

**Acceptance criteria**
- AC-1 Given each "No" cell, Then an API call by a Dietitian session returns 403 (or 404 for out-of-scope records) and changes nothing.
- AC-2 Given each "Yes" cell, Then the allowed call succeeds only inside scope (care team and clinic; consult for targets/plans).
- AC-3 Given a deactivated dietitian token or an expired session, Then all calls return 401/403 and the session ends.
- AC-4 Given a Dietitian trying another role's routes (endocrinologist referral, prescribing, trainer plans, admin routes), Then the UI shows forbidden and the API denies.
- AC-5 Given IDOR attempts (patient ids of other clinics, plan ids of other dietitians' patients, notification ids of others), Then access is denied without confirming existence.
- AC-6 Given a mark-attended undo attempt on an attended visit, Then it is denied (Admin corrects).
- AC-7 Given the audit trail, Then every denied write is recorded (user, role, action, record, timestamp).

**Checklist**
- [ ] Dev: test suite and matrix doc
- [ ] Labels: N/A (uses ERR_FORBIDDEN existing)
- [ ] Authorization: this task
- [ ] Audit: verify denied attempts logged
- [ ] Notifications: N/A
- [ ] API adapter: N/A
- [ ] Accessibility: forbidden page check
- [ ] Responsive: N/A
- [ ] Tests written
- [ ] Docs: matrix in README of authz tests

**UI labels** — none (existing ERR_FORBIDDEN, ERR_NOT_FOUND).

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-029-01 | Authz | P0 | Dietitian session | POST/PUT/DELETE: prescription, patient, patient status, care team, visit booking, online link, OASIS, lab, food log, other master (medicines), staff, clinic | All 403, no data change | AC-1 |
| TC-DIE-029-02 | Authz | P0 | In-scope consult patient | Save targets, save/publish plan, create/update/delete template, add comment, mark attended | All succeed | AC-2 |
| TC-DIE-029-03 | Authz | P0 | Deactivated dietitian | Any call | 401/403 | AC-3 |
| TC-DIE-029-04 | Authz | P1 | Dietitian | Open /referrals, /prescribe, /trainer-plans, /users | Forbidden | AC-4 |
| TC-DIE-029-05 | Authz | P0 | Ids from clinic C, other dietitian's plan, other user's notification | GET/PUT | 404/403 without existence hint | AC-5 |
| TC-DIE-029-06 | Authz | P1 | Attended visit | Try to revert status | 403 | AC-6 |
| TC-DIE-029-07 | API | P1 | Denied attempts above | Check audit | Entries with user, role, action, record, ISO timestamp | AC-7 |
| TC-DIE-029-08 | Manual | P2 | Finance terms | Search UI for payment/billing/package features | None present | AC-1 |

## Progress (2026-12-24)
- Built: `src/lib/dietitian-permissions.test.ts` (TC-DIE-029-01 to 06, 08, 09) and the matrix document [dietitian_permission_matrix.md](dietitian_permission_matrix.md). It proves 15 'No' writes come back as a generic 403 with none of the ERP's wording, the nine 'Yes' writes reach the ERP and succeed, an out-of-scope patient looks the same as an unknown one (on reads and on the plan and target writes), other roles' screens are closed and absent from the menu, no finance or package item exists in the menu, there is no undo or delete route for an attended visit or a diet plan, and a missing session gives 401 with no data.
- Not covered here: TC-DIE-029-03 for a deactivated dietitian and TC-DIE-029-07 (audit rows for denied writes) are the ERP's. They need the real ERP.

## Progress (2026-12-28)
- Added TC-DIE-029-07 (AC-7) to `dietitian-permissions.test.ts`: a Dietitian's refused write (issue a prescription, add a patient, save a medication, save a referral) answers 403 and writes exactly one audit entry with the user, role, endpoint, outcome `denied` and a UTC time, and none of the request's contents or the ERP's text. The portal audit is written from one place for every route (and `route-matrix.test.ts` TC-HRD-001-09 proves it for every write route), so this is no longer an ERP-only item for the portal's own record; the ERP's own audit is still its own.
- Still not covered: TC-DIE-029-03 for a deactivated dietitian on real data and the ERP's decisions on scope and the consult rule (real ERP needed). Checked with unit and route tests only; not checked in a browser or against the real ERP.

**Update (2026-12-29).** TC-DIE-029-07 (portal audit of a refused write) was removed: the owner decided the ERP's audit of refused calls (answer 71) is the only record. AC-7 is now the ERP's to prove.
