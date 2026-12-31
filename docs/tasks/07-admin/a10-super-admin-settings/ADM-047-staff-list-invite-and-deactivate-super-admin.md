# ADM-047 — Staff list, invite and deactivate (Super-admin)

| Field | Value |
| ----- | ----- |
| Epic | A10 Super-admin settings: privacy, terms, clinics, care team, staff |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | CANCELLED |
| Blocked by | ERP: no endpoints for listing, inviting or deactivating staff, and no ERP task id stated; the FRDs only mention 'Staff & clinics' without describing it (Open question 1) |
| Depends on | FND-010, FND-012, ADM-005, ADM-045, FND-015 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 7.3 (Staff & clinics > Clinics), 8 (audit); ERP guide auth.invite_inspect / invite_activate, portal.me.get (ACCOUNT_DEACTIVATED), capability `masters.staff_clinics` |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — The brief asks for staff management; neither FRD specifies it. What is known: the capability `masters.staff_clinics` ('Manage staff and clinics') is Business Admin only; staff records have a status (Active, Invited, Deactivated: `portal.me.get` answers NO_PORTAL_ACCESS for Invited and ACCOUNT_DEACTIVATED 'This account has been deactivated. Contact your super-admin.' for Deactivated); the invite acceptance screen is FND-010 (`auth.invite_inspect`, `auth.invite_activate`). This task is the Super-admin side that the ERP must support first: a Staff list (name, work email, role(s), linked clinics, status Active / Invited / Deactivated), 'Invite staff' (name, work email, mobile (required on the staff record), role, clinics) that sends the invite, 'Resend invite', and 'Deactivate' / 'Reactivate' with a confirmation. Deactivation must end the person's sessions (FND-011) and remove them from clinic care teams (ADM-046; past history stays). Open questions for BA/ERP: (1) is this screen in scope and in which FRD; (2) endpoints and error codes; (3) can Clinic Admin invite staff of their own clinics (the capability says no); (4) can the last Business Admin be deactivated; (5) does deactivation need a reason; (6) are roles changed here or in Desk only. Task stays WAITING EXTERNAL until answered; no code before the contract.

**Scope** — In: specification of the list, invite, resend and deactivate flows, capability gating and tests once the contract exists. Out: Invite acceptance (FND-010), role/capability editing (Desk).

**Acceptance criteria**
- AC-1 Given a Business Admin, When Staff & clinics > Staff opens, Then it lists staff with name, work email, roles, linked clinics and status Active, Invited or Deactivated.
- AC-2 Given 'Invite staff', When name, work email (valid), mobile (10-digit) and role are given and the server confirms, Then the person appears with status Invited and the invite email is sent by the server; before the answer nothing is listed.
- AC-3 Given an Invited person, When 'Resend invite' is pressed, Then a new invite is sent and the previous link is no longer valid (server rule).
- AC-4 Given 'Deactivate', When the user confirms, Then the status becomes Deactivated only after the server confirms, the person can no longer sign in (ACCOUNT_DEACTIVATED) and appears no longer in care-team selectors.
- AC-5 Given the user is the last active Business Admin, When Deactivate is pressed, Then it is blocked with an explanation (rule to confirm).
- AC-6 Given a user without `masters.staff_clinics`, When the route is opened, Then the forbidden state shows and the server refuses writes with 403.
- AC-7 Given the audit rule, When staff are invited or deactivated, Then user, role, action, record and time are recorded server-side.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_STAFF_TITLE | Staff | Page title |
| ADMIN_STAFF_COLUMN_NAME | Name | Column |
| ADMIN_STAFF_COLUMN_EMAIL | Work email | Column |
| ADMIN_STAFF_COLUMN_ROLES | Roles | Column |
| ADMIN_STAFF_COLUMN_CLINICS | Clinics | Column |
| ADMIN_STAFF_COLUMN_STATUS | Status | Column |
| ADMIN_STAFF_STATUS_ACTIVE_BADGE | Active | Badge |
| ADMIN_STAFF_STATUS_INVITED_BADGE | Invited | Badge |
| ADMIN_STAFF_STATUS_DEACTIVATED_BADGE | Deactivated | Badge |
| ADMIN_STAFF_INVITE_BUTTON | Invite staff | Button |
| ADMIN_STAFF_INVITE_TITLE | Invite staff | Dialog title |
| ADMIN_STAFF_RESEND_BUTTON | Resend invite | Row action |
| ADMIN_STAFF_DEACTIVATE_BUTTON | Deactivate | Row action |
| ADMIN_STAFF_REACTIVATE_BUTTON | Reactivate | Row action |
| ADMIN_STAFF_DEACTIVATE_CONFIRM_TITLE | Deactivate {name}? | Confirm |
| ADMIN_STAFF_DEACTIVATE_CONFIRM_BODY | They will be signed out and can no longer sign in. | Confirm |
| ADMIN_STAFF_LAST_ADMIN_ERROR | The last active Super-admin cannot be deactivated. | Error |
| ADMIN_STAFF_EMPTY | No staff yet. | Empty state |
| ADMIN_STAFF_LOAD_ERROR | We could not load staff. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-047-01 | API | P2 | Mock staff list | Open | All columns and statuses | AC-1 |
| TC-ADM-047-02 | API | P1 | Valid and invalid invite input | Invite | Listed as Invited after response; validation errors otherwise | AC-2 |
| TC-ADM-047-03 | API | P1 | Invited person | Resend | New invite; old link invalid | AC-3 |
| TC-ADM-047-04 | E2E | P0 | Active person with a session | Deactivate; confirm | Status after response; sign-in refused; session ended | AC-4 |
| TC-ADM-047-05 | API | P1 | Single Business Admin | Deactivate | Blocked | AC-5 |
| TC-ADM-047-06 | Authz | P0 | Clinic Admin | Open; POST | Forbidden; 403 | AC-6 |
| TC-ADM-047-07 | API | P1 | ERP contract test | Invite; deactivate | Audit entries | AC-7 |
| TC-ADM-047-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
