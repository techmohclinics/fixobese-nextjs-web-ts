# TRN-003 — Trainer sign-in adoption and verification

| Field | Value |
| ----- | ----- |
| Epic | T1 Setup and access |
| Portal | Personal trainer |
| Type | Task (verification + contract) |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | OD-1, OD-12 |
| Depends on | FND-007, FND-008, FND-009, FND-010, FND-011, TRN-001 |
| FRD reference | DEVELOPMENT_PLAN 4 (Personal Trainer), 10 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — The Gym Trainer role id is `FX Gym Trainer` (confirmed); sign-in is the same staff flow as the other roles (`auth.staff_login`). Build menus from `me.capabilities`, not role names. OD-12 (BA re-issue of the Trainer FRD) remains. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Confirm that every shared authentication flow works for the Personal trainer role without trainer-specific code, and agree with ERPNext how the trainer role, active flag, registered WhatsApp number and clinic assignments are returned at sign-in. Nothing from FRD section 1 is built. Output is a verified checklist, a contract note and the fixes needed.

**Scope**
- In: run the shared flows with a trainer account: invite activation, email/password, WhatsApp OTP (10-min expiry, resend after 30 s, 6 digits), forgot/reset (30-min token), lockout (5 failures / 15 min, remaining attempts shown), deactivated account message, 30-minute idle timeout, logout; confirm session carries role and clinic assignment ids; confirm deactivation ends sessions; confirm the dropped FRD items have no UI.
- Out: building the flows (FND-007..FND-011).

**Acceptance criteria**
- AC-1 Given a trainer invite link, When the trainer sets a valid password, Then activation succeeds and the next sign-in requires OTP.
- AC-2 Given correct email/password, Then a 6-digit code is sent by WhatsApp (not SMS) and the verification page text says WhatsApp.
- AC-3 Given five consecutive wrong passwords, Then the account is locked for 15 minutes; remaining attempts are shown before the lock; reset password clears the lock.
- AC-4 Given the trainer is idle for 30 minutes (keep-signed-in ticked or not), Then the session ends with the shared timeout message and unsaved plan-builder or marking data is discarded.
- AC-5 Given Admin deactivates the trainer while signed in, Then the next request ends the session and the sign-in page shows the shared deactivated-account message.
- AC-6 Given the session payload, Then it lists the trainer's authorized clinic ids and role `personal_trainer`; there is no 12-hour expiry, no code request screen and no "Send to Super-admin instead" control anywhere.
- AC-7 Given the contract is agreed, Then it is recorded in the ERPNext contract document (OD-1) with field names for role, active, WhatsApp number and clinic assignment list.

**Checklist**
- [ ] Dev: fixes only where trainer role breaks a shared flow
- [ ] Labels: no new keys (all existing FND keys); verify role-name parameter
- [ ] Authorization: role claim and clinic assignment present in session
- [ ] Audit: failed attempts and locks appear for the trainer account
- [ ] Notifications: WhatsApp OTP delivery checked with stub
- [ ] API adapter: contract note (OD-1)
- [ ] Accessibility: covered by FND tasks; spot check
- [ ] Responsive: sign-in on phone and tablet
- [ ] Tests written
- [ ] Docs: update the Trainer FRD discrepancy list for the BA (OD-12)

**UI labels** — none new. Existing: all AUTH_* keys from FND-007..FND-010; trainer subtitle comes from TRN-001.

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-003-01 | E2E | P0 | Fresh trainer invite | Open link, set password `Fixo1234` | Activated; next login asks for OTP | AC-1 |
| TC-TRN-003-02 | E2E | P0 | Active trainer | Login, inspect verification page | Text mentions WhatsApp; 6 input boxes | AC-2 |
| TC-TRN-003-03 | E2E | P0 | Active trainer | 5 wrong passwords | 5th failure locks 15 min; attempts remaining shown after 1-4; audit shows lock | AC-3 |
| TC-TRN-003-04 | E2E | P1 | Locked trainer | Complete forgot/reset | Lock cleared; login works | AC-3 |
| TC-TRN-003-05 | E2E | P0 | Signed in, fake clock | Advance 30 min idle while builder has unsaved text | Timeout message; builder text gone | AC-4 |
| TC-TRN-003-06 | E2E | P0 | Signed in | Admin deactivates | Next click ends session with deactivated message | AC-5 |
| TC-TRN-003-07 | Authz | P0 | Signed in | Decode session | role=`personal_trainer`; clinic ids present; expiry not 12 h | AC-6 |
| TC-TRN-003-08 | Manual | P1 | Built app | Search UI for "front desk", "Request code", "Location" | No hits | AC-6 |
| TC-TRN-003-09 | Manual | P1 | ERPNext contact | Review contract note | Fields documented | AC-7 |
| TC-TRN-003-10 | E2E | P2 | Phone 375 px, tablet 768 px | Run sign-in and OTP | Usable, no horizontal scroll | AC-2 |
| TC-TRN-003-LBL | Unit | P1 | none | Label check | No new hard-coded text on trainer sign-in pages | all |

**Status transition notes** — remains WAITING EXTERNAL until OD-1 trainer-role contract is received; UAT needs BA confirmation that the FRD is re-issued (OD-12).

## Progress (2026-12-24)
- Verification only. The shared sign-in flows (email and password, WhatsApp code and resend wait, lockout and attempts left, forgot and reset, invite activation, wrong-portal refusal) have their own tests (FND-007 to 010) and the trainer role is recognised from the ERP's `FX Gym Trainer` role (src/lib/auth/roles.test.ts, guard and sign-in tests with the personal_trainer portal). Not verified: any of it with a real trainer account against the ERP (invite, WhatsApp delivery, five-failure lock, 30-minute idle end, deactivation while signed in), and the contract note for OD-1 is not written. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
