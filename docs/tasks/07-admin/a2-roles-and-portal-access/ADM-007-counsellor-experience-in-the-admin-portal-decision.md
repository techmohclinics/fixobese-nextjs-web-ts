# ADM-007 — Counsellor experience in the Admin portal (decision spike)

| Field | Value |
| ----- | ----- |
| Epic | A2 Roles, capabilities and portal access |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | BACKLOG |
| Blocked by | Business decision: capabilities of `FX Counsellor` (Open question 1) |
| Depends on | ADM-005 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 6.2 Counsellor Consults; ERP guide capability appendix; PENDING.md ('Does the Counsellor have a separate menu from Clinic Admin?') |

**Decision (2026-12-15)** — Clinic Admin and Counsellor are separate ERP roles that both open this portal. For now they hold the same capabilities; if their permissions should differ later, the ERP team changes the role's capability list and this portal follows (menu, routes and buttons come from `me.capabilities`, never from the role name, so no code change). What is needed now is on the ERP side: the default capability file gives `FX Counsellor` no capability, so a Counsellor-only user gets `NO_PORTAL_ACCESS` until the ERP grants Counsellor the same capabilities as Clinic Admin. Nothing to build here beyond the test of AC-2 to AC-4.

**Description** — Spike. The six roles of the ERP guide include Counsellor with scope `linked_clinics`, but in the 65-code appendix no capability lists Counsellor as a default holder, so a user whose only role is `FX Counsellor` would get `NO_PORTAL_ACCESS` from `portal.me.get` ('no portal role'). The FRD talks about 'counsellor consults' and the counsellor taking the first-consult call. Deliver a decision note and, once the ERP grants capabilities, the menu for Counsellor. Open questions: (1) which capabilities does Counsellor hold (assumed: `patient.view`, `appointment.view`, `callback.work`, `assessment.view_result`)? (2) does the Counsellor use the Admin sidebar filtered by capability (ADM-005) or a smaller menu? (3) can a Counsellor edit the assessment? The FRD says only Admin and Super-admin edit. No code until answered beyond verifying that ADM-005 yields a usable shell with an arbitrary capability set.

**Scope** — In: decision record, capability bundle proposal, test of the shell with a Counsellor-like capability set. Out: Granting capabilities (ERP/Desk).

**Acceptance criteria**
- AC-1 Given the ERP appendix, When the spike is complete, Then a written list states which of the 65 codes Counsellor needs and who approved it.
- AC-2 Given a Counsellor-like capability set (`patient.view`, `appointment.view`, `callback.work`, `assessment.view_result`), When the Admin shell renders, Then only matching items are shown and no screen errors.
- AC-3 Given Counsellor lacks `assessment.edit`, When the user opens an assessment record, Then every field is read-only and 'Save' is absent (server answers 403 to a write).
- AC-4 Given Counsellor with no capabilities, When `portal.me.get` answers NO_PORTAL_ACCESS, Then the user sees the existing no-access state, not an empty portal.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| existing: AUTH_ROLE_FORBIDDEN | from FND | No portal access state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-007-01 | Manual/UAT | P1 | BA and ERP present | Review the capability list | Signed-off list recorded in the task | AC-1 |
| TC-ADM-007-02 | Component | P2 | Counsellor-like caps | Render shell | Only matching items; no errors | AC-2 |
| TC-ADM-007-03 | Authz | P0 | No assessment.edit | Open record; POST save | Read-only UI; 403 from server | AC-3 |
| TC-ADM-007-04 | Component | P2 | me returns NO_PORTAL_ACCESS | Sign in | No-access state shown | AC-4 |
| TC-ADM-007-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
