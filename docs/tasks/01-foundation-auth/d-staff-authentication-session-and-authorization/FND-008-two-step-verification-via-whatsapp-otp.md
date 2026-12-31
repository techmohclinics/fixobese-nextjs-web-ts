# FND-008 — Two-step verification via WhatsApp OTP

| Field | Value |
| ----- | ----- |
| Epic | D — Staff authentication, session and authorization |
| Portal | All three |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-2 (WhatsApp provider, template, fallback, failure copy), OD-7 (OTP ownership); UI can be built against the FND-018 stub |
| Depends on | FND-007, FND-018 |
| FRD reference | Dietitian 1.2; Endocrinologist 1.2; DEVELOPMENT_PLAN.md section 4 decision (WhatsApp replaces SMS) |

**Description** — The `/verify` screen after correct credentials. A 6-digit one-time code is sent by WhatsApp (not SMS; the FRDs say SMS, the product decision overrides) to the mobile number registered on the staff account. Not implemented today: there is no `/verify` page, only the redirect from the sign-in form.

**Scope**
- In: page `/verify` guarded by the challenge cookie; masked number display (for example "+91 98••• ••657": country code, first 2 digits, last 3 digits); note "One-time code · expires in 10 min"; six single-digit boxes with auto-advance, backspace to previous, paste of 6 digits fills all, numeric only, `inputmode="numeric"`, `autocomplete="one-time-code"`; Verify button; Resend after 30 s countdown (invalidates previous code, restarts both timers); error "That code is incorrect or has expired."; delivery-failure handling (OD-2); attempt limits; successful verify creates the session and routes to the role home (Dietitian: Diet tracking; Endocrinologist: My Patients; Trainer: Today); audit.
- Out: choosing the WhatsApp provider (OD-2), building SMS/voice fallback (only the UI state for "send failed" plus configurable next step), session internals (FND-011).

**Acceptance criteria**
- AC-1 Given a valid challenge, then the screen shows the masked mobile number (the full number is never in HTML/JS), the note "One-time code · expires in 10 min", six empty boxes and a disabled Resend with a visible countdown.
- AC-2 Given typing 1,2,3,4,5,6, then focus moves to the next box after each digit, non-digits are rejected, Backspace on an empty box moves focus to the previous box, and arrow keys move between boxes.
- AC-3 Given the user pastes "123456" (also "123 456" or "123-456") into any box, then all six boxes fill and focus lands on Verify; fewer than 6 digits fill only the available boxes and extra digits are ignored; paste never auto-submits.
- AC-4 Given fewer than 6 digits entered, when Verify is pressed, then the field-level message shows (proposed "Enter the 6-digit code.") and no request is made.
- AC-5 Given a wrong code, then "That code is incorrect or has expired." shows, boxes clear, focus returns to box 1, and the failure counts toward the attempt limit (value per OD-2/OD-7; proposal 5 attempts, then the user must sign in again).
- AC-6 Given a code older than 10 minutes (server time), then verify fails with the same message; the client never decides expiry authoritatively.
- AC-7 Given a correct code, then the session is created, the challenge cookie is cleared, the user lands on their portal home, and Back does not return to a usable `/verify`.
- AC-8 Given Resend, then it is disabled for 30 s after the previous code was sent (countdown visible), enabled at 30 s; pressing it sends a new code, invalidates the previous one (old code fails with the standard message), restarts the 30 s and 10 min timers and shows a "new code sent" confirmation.
- AC-9 Given two quick Resend clicks or two open tabs, then only the last-sent code is valid; the older tab fails safely with the standard message.
- AC-10 Given WhatsApp delivery failure (provider error or number not on WhatsApp), then the screen shows a delivery-failure message (copy per OD-2) with the available next step (Resend, fallback channel if enabled, or contact super-admin) without revealing the full number or provider error text.
- AC-11 Given a missing, expired or other-portal challenge cookie, then `/verify` redirects to sign-in and the verify POST returns 401.
- AC-12 Given any verify success, failure or resend, then the server writes audit entries (action, role, UTC ISO time) and never stores or logs the code.
- AC-13 Given a phone browser that supports it, then the OTP autofill (`autocomplete="one-time-code"`) populates the boxes.

**Checklist**
- [x] Dev · [x] Labels · [ ] Authorization (cookie-bound challenge; challenge role must equal portal role) · [ ] Audit · [ ] Notifications: n/a (delivery is a backend concern) · [ ] API adapter (FND-018 `otp.verify`, `otp.resend`) · [x] Accessibility (box group, per-digit labels, polite countdown) · [ ] Responsive · [x] Tests written · [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| AUTH_VERIFY_TITLE | 2-Step Verification | Heading |
| AUTH_VERIFY_SUBTITLE | We sent a 6-digit code by WhatsApp to {maskedNumber}. (proposed; WhatsApp replaces FRD "SMS") | Subtitle |
| AUTH_VERIFY_NOTE | One-time code · expires in 10 min | Note (FRD exact) |
| AUTH_OTP_GROUP_ARIA | One-time code | Box group |
| AUTH_OTP_DIGIT_ARIA | Digit {index} of 6 | Each box |
| AUTH_OTP_INCOMPLETE_ERROR | Enter the 6-digit code. (proposed) | Validation |
| AUTH_OTP_INVALID_ERROR | That code is incorrect or has expired. | FRD exact |
| AUTH_VERIFY_BUTTON | Verify | Button |
| AUTH_RESEND_BUTTON | Resend Code | Link/button |
| AUTH_RESEND_COUNTDOWN | Resend available in {seconds}s (proposed) | Countdown |
| AUTH_RESEND_SENT_TOAST | A new code was sent. (proposed) | Confirmation |
| AUTH_OTP_DELIVERY_FAILED | We couldn't send the code by WhatsApp. Try again or contact your super-admin. (proposed, OD-2) | Failure |
| AUTH_OTP_ATTEMPTS_EXCEEDED | Too many incorrect codes. Please sign in again. (proposed) | Attempt cap |
| existing: AUTH_BACK_TO_SIGN_IN | Back to sign in | Link |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-008-01 | Component | P0 | Challenge for +91 98765 43657 | Render | Shows "+91 98••• ••657"; full number absent from DOM/JS; note exact; Resend disabled | AC-1 |
| TC-FND-008-02 | Component | P0 | none | Type 1-2-3-4-5-6; try "a"; Backspace on empty box 4 | Auto-advance per digit; "a" ignored; Backspace moves to box 3 | AC-2 |
| TC-FND-008-03 | Component | P0 | none | Paste "123456", "123 456", "12345", "1234567" | First two fill 6 boxes; "12345" fills 5, no submit; "1234567" fills 6, extra ignored | AC-3 |
| TC-FND-008-04 | Component | P1 | 5 digits entered | Press Verify | "Enter the 6-digit code."; no request | AC-4 |
| TC-FND-008-05 | API | P0 | OTP fixture 123456 | Verify with 000000 | "That code is incorrect or has expired."; boxes cleared; focus box 1 | AC-5 |
| TC-FND-008-06 | API | P0 | Fake clock | Issue at T0; verify at T0+599 s; second challenge verify at T0+601 s | 599 s succeeds; 601 s fails with exact message | AC-6 |
| TC-FND-008-07 | E2E | P0 | Dietitian account | Sign in, verify correct code | Lands on Diet tracking; challenge cookie cleared; Back does not show usable verify | AC-7 |
| TC-FND-008-08 | Unit | P0 | Fake timers | Mount; advance 29 s, 30 s; press Resend; advance 29 s | Disabled at 29 s, enabled at 30 s; after resend disabled until +30 s | AC-8 |
| TC-FND-008-09 | API | P0 | Codes A then B | Resend; verify A then B | A rejected with standard message; B accepted | AC-8, AC-9 |
| TC-FND-008-10 | E2E | P1 | Two tabs on verify | Resend in tab 1 then tab 2; enter tab 1 code in tab 1 | Fails; code from tab 2 works | AC-9 |
| TC-FND-008-11 | API | P1 | Provider returns failure | Sign in | Failure message shown; no provider text; audit `otp_send_failed` | AC-10, AC-12 |
| TC-FND-008-12 | Authz | P0 | No cookie, then cookie issued for another portal | Open `/verify`; POST verify | Redirect to sign-in; verify returns 401 | AC-11 |
| TC-FND-008-13 | API | P1 | Spy on audit and logs | Verify success, failure, resend | Entries exist; code value absent from every payload | AC-12 |
| TC-FND-008-14 | Manual | P2 | Android Chrome with WhatsApp | Receive code | Autofill suggestion appears where supported | AC-13 |
| TC-FND-008-15 | A11y | P1 | Screen reader | Navigate boxes; resend countdown | Group named, digit labels read, countdown announced politely not every second | AC-2, AC-8 |
| TC-FND-008-LBL | Unit | P1 | Catalogue | Keys exist; screen with keys shows no literal English | Pass | All |

## Implementation notes

Server side done: `POST /api/auth/verify` (6-digit code, keep-signed-in remembered from step one, tokens only in httpOnly cookies, wrong-portal accounts get `role_forbidden`), `POST /api/auth/resend` (new challenge replaces the old one). OTP screen (`/verify`) still to build. Doc notes to honour: "WhatsApp, not SMS"; a successful send does not prove delivery (proposed hint text needs client sign-off); `OTP_RESEND_TOO_SOON` means keep the current challenge.

Update 2026-12-09: `/verify` built (guarded by the challenge cookie, redirects to `/` without it), six-box OTP input (auto-advance, Backspace, arrows, paste of "123 456", `autocomplete=one-time-code`), 30 s resend countdown from the server's `resend_in` (a resend replaces the challenge), attempts-left shown from `OTP_INVALID`, `OTP_LOCKED` message, delivery failure message, WhatsApp hint (proposed text, not yet agreed with the client). Tests TC-FND-008-02..05, 07, 08, 12, 15. Not verified: the real ERP (no test server), phone autofill (TC-14, manual), two-tab resend (TC-10, E2E needs Playwright browsers), audit entries (the ERP owns them; to confirm).
