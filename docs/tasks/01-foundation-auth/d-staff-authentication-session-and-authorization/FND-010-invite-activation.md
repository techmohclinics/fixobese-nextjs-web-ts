# FND-010 — Invite activation

| Field | Value |
| ----- | ----- |
| Epic | D — Staff authentication, session and authorization |
| Portal | All three |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | FND-018 (invite lookup/activate endpoints, OD-1, OD-7) |
| Depends on | FND-009, FND-018 |
| FRD reference | Dietitian 1.4; Endocrinologist 1.4; DEVELOPMENT_PLAN.md section 4 |

**Description** — Super-admin invites staff by email; the link opens "Activate an Invite" with invited name, work email and role (read-only) plus New Password and Confirm Password. Activation sets the password, marks the account Active and continues to 2-Step Verification (FND-008). No public sign-up. Sign-in form already links to `/activate-invite`; page does not exist.

**Scope**
- In: `/activate-invite?token=…`; read-only identity block (name, email, role label from `COMMON_ROLE_*`); password policy; expired/used invite message; token single use; hand-off to OTP (challenge cookie like sign-in); audit.
- Out: sending invites and deactivation (Admin/Super-admin portal FRDs).

**Acceptance criteria**
- AC-1 Given a valid invite, then the screen shows the invited name, work email and role as read-only text (not editable inputs) and the two mandatory password fields.
- AC-2 Given New Password under 8 characters, without a letter or without a number, then the matching message shows; Confirm Password differing shows "Passwords do not match."; both mandatory messages show when empty.
- AC-3 Given valid input, when Activate Account is pressed, then the password is set, the account becomes Active, the invite is consumed, an OTP challenge is created and the user is taken to 2-Step Verification; refreshing the activation URL afterwards shows the expired/used message.
- AC-4 Given an expired, already-used, revoked or malformed invite, then "This invite has expired. Ask your super-admin to send a new one." shows and no form is displayed.
- AC-5 Given a role that is not Dietitian, Endocrinologist or Personal trainer (for example Admin), then this portal's activation refuses with the same generic invite message (no role leak) per the role scope of the portal.
- AC-6 Given a double click or two tabs submitting, then the account is activated once and the second request gets the expired/used message.
- AC-7 Given audit, then invite viewed (optional), activation success and activation failure are recorded with UTC ISO time; token and password are never logged and the token is removed from the address bar after load.
- AC-8 Given a deactivated account later receives an old invite token, then activation is refused (generic message).

**Checklist**
- [x] Dev · [x] Labels · [ ] Authorization · [ ] Audit · [ ] Notifications: n/a · [ ] API adapter (`identity.getInvite`, `identity.activate`) · [x] Accessibility · [ ] Responsive · [x] Tests written · [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| AUTH_INVITE_TITLE | Activate your account (proposed; FRD name "Activate an Invite") | Heading |
| AUTH_INVITE_NAME_LABEL | Name | Read-only |
| AUTH_INVITE_EMAIL_LABEL | Work Email | Read-only (existing AUTH_WORK_EMAIL_LABEL) |
| AUTH_INVITE_ROLE_LABEL | Role | Read-only |
| AUTH_INVITE_BUTTON | Activate Account | Button (FRD) |
| AUTH_INVITE_EXPIRED | This invite has expired. Ask your super-admin to send a new one. | Error (FRD exact) |
| existing: AUTH_NEW_PASSWORD_LABEL, AUTH_CONFIRM_PASSWORD_LABEL, AUTH_PASSWORD_MISMATCH_ERROR, COMMON_ROLE_*, AUTH_BACK_TO_SIGN_IN | | |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-010-01 | Component | P0 | Invite for "Ravi Patel", ravi.patel@fixobese.in, Endocrinologist | Open link | Name, email, "Endocrinologist" shown as text (no inputs); 2 password fields | AC-1 |
| TC-FND-010-02 | Component | P0 | none | Submit empty; "Pass1"; "abcdefgh"; "12345678"; mismatch | Required, min-length, letter, number and mismatch messages respectively; no request | AC-2 |
| TC-FND-010-03 | E2E | P0 | Valid invite | Enter "Passw0rd1" twice, Activate | Account Active; redirected to 2-Step Verification; reopening link shows expired message | AC-3 |
| TC-FND-010-04 | API | P0 | Fake clock, expired, used, revoked, garbage tokens | Open each | "This invite has expired. Ask your super-admin to send a new one."; no form | AC-4 |
| TC-FND-010-05 | Authz | P1 | Invite for role Admin | Open on staff portal | Generic invite message; no role leaked | AC-5 |
| TC-FND-010-06 | API | P1 | Valid invite | Two concurrent activations | One success, one expired/used | AC-6 |
| TC-FND-010-07 | API | P1 | Audit/log spy | Activate success and failure | UTC ISO audit entries; no token/password in logs; token cleared from URL | AC-7 |
| TC-FND-010-08 | API | P2 | Deactivated account with old token | Activate | Refused with generic message | AC-8 |
| TC-FND-010-LBL | Unit | P1 | Catalogue | Keys exist; screen with keys shows no English | Pass | All |

## Implementation notes

Server side done: `POST /api/auth/invite` (lookup with `token`, activate when `password` is present). The ERP email links to `/activate?token=` (the old task said `/activate-invite`; the sign-in link must be changed to match). Roles outside the three portals get the same answer as an expired link.

Update 2026-12-09: `/activate` built (path taken from the ERP email link; the old task text said `/activate-invite`). Shows name, email and role as text, two password fields, then continues to `/verify`; expired invites show the message and an "Already activated? Sign in" link (needed because closing the page before the code step also gives `INVITE_EXPIRED`). Invites for roles outside the three portals get the same expired message. Tests TC-FND-010-01, 03, 04. Open: the real ERP role ids for Endocrinologist and Personal trainer.
