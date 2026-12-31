# HRD-003 — Accessibility audit and fixes

| Field | Value |
| ----- | ----- |
| Epic | H2 — Quality attributes |
| Portal | All three (Trainer marking on phone/tablet) |
| Type | Task |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none (runs as screens land) |
| Depends on | FND-004, FND-005, FND-006, FND-007, FND-008 and portal screens |
| FRD reference | DEVELOPMENT_PLAN.md section 3.8 and section 8 (Accessibility/regression); Trainer FRD 6 (marking on phone/tablet) |

**Description** — Audit and fix keyboard operation, visible focus, focus trapping/restoration, ARIA, labels and error association, colour contrast, reduced motion and screen-reader labels for critical forms (sign-in, OTP, reset, invite, prescription, macro targets, plan builders, marking). Trainer marking must work with touch on phone and tablet.

**Scope**
- In: automated axe checks in CI on key pages and states; manual keyboard walkthroughs; screen-reader pass (NVDA + Chrome on Windows, VoiceOver on iOS Safari for Trainer marking); contrast measurement; reduced-motion; zoom/reflow 200%/400%; touch target >= 44 px on Trainer marking; findings log with severity and owner; fixes (or follow-up tasks for large items).
- Out: native mobile app accessibility; WCAG AAA.

**Acceptance criteria**
- AC-1 Given each page in the inventory (sign-in, verify, forgot, reset, activate, shell, each list, patient details, dialogs, charts page, Trainer marking), then automated axe reports 0 critical and 0 serious violations in the default, error, loading and empty states.
- AC-2 Given keyboard only, then every interactive element is reachable and operable in logical order, focus is always visible (>= 3:1), no keyboard traps, skip link works, and custom controls (OTP boxes, segmented control, date picker, tabs, dialogs, drawers, table sort, pager) follow ARIA authoring patterns.
- AC-3 Given any dialog/drawer/panel (notifications, PDF viewer, confirmation, add/edit dialogs, mobile menu), then focus moves in on open, is trapped, Escape closes, and focus returns to the trigger.
- AC-4 Given forms, then every field has a programmatic label, required state, `aria-invalid` and `aria-describedby` linking its inline error; submission errors are announced; the password toggle exposes state; the OTP group exposes six labelled digits and announces the resend countdown politely.
- AC-5 Given text and UI components, then contrast is >= 4.5:1 (normal text), 3:1 (large text, icons, focus indicators, chart marks), including badge colours (green/amber/red/grey/blue) and chart red markers and target dashes (not colour-only: markers also differ by shape or text, status badges carry text).
- AC-6 Given `prefers-reduced-motion: reduce`, then no non-essential animation runs (skeleton shimmer, spinner replaced with static indicator, transitions removed).
- AC-7 Given zoom 200% and 400% at 1280 px width, then content reflows without loss; at 360 px width no horizontal scrolling except inside data tables.
- AC-8 Given Trainer marking on a 360x640 phone and a 768x1024 tablet (touch), then targets are >= 44x44 px, set inputs show numeric keypads (`inputmode`), mark-all and save are reachable without precision gestures, no hover-only function, and the flow can be completed with VoiceOver/TalkBack.
- AC-9 Given charts, then each has a text alternative (data table or summary), and tooltips are available on keyboard focus.
- AC-10 Given findings, then each is logged (page, WCAG criterion, severity, fix PR); all critical/serious are closed before release; moderate/minor have owners and dates.

**Checklist**
- [ ] Dev (fixes) · [ ] Labels (add missing aria-label keys through the catalogue and update HRD-011 audit) · [ ] Authorization: n/a · [ ] Audit: n/a · [ ] Notifications: n/a · [ ] API adapter: n/a · [ ] Accessibility (this task) · [ ] Responsive · [ ] Tests written (axe in CI) · [ ] Docs (findings log)

**UI labels** — Added only as findings require; each new key goes to `uiLabels.ts` and `ui-labels-en.json` and is recorded in the findings log.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-HRD-003-01 | A11y | P0 | Page inventory | Run axe on every page in default/error/loading/empty states | 0 critical/serious | AC-1 |
| TC-HRD-003-02 | A11y | P0 | Sign-in, OTP, reset, activate | Keyboard only: complete flows | All steps reachable; visible focus; Enter submits | AC-2, AC-4 |
| TC-HRD-003-03 | A11y | P0 | Dialogs/drawers list | Open, Tab loop, Escape | Focus trapped and restored on each | AC-3 |
| TC-HRD-003-04 | A11y | P1 | NVDA + Chrome | Submit sign-in with empty fields; OTP wrong code | Errors announced; invalid fields identified; OTP group read as one-time code with digit labels | AC-4 |
| TC-HRD-003-05 | A11y | P1 | Contrast tool | Measure text, badges, focus ring, chart markers | All meet thresholds; red marker has non-colour cue | AC-5 |
| TC-HRD-003-06 | A11y | P2 | Reduced-motion emulation | Load pages | No animations | AC-6 |
| TC-HRD-003-07 | A11y | P2 | 200% and 400% zoom; 360 px | Inspect key pages | No clipped content; no horizontal scroll outside tables | AC-7 |
| TC-HRD-003-08 | Manual | P0 | Real iPhone and Android phone, iPad | Trainer marks 3 exercises incl. 10 sets, mark-all, save | Targets >= 44 px; numeric keypad; completes with VoiceOver/TalkBack | AC-8 |
| TC-HRD-003-09 | A11y | P1 | Chart page | Focus a point with keyboard; read table | Tooltip on focus; table lists all values | AC-9 |
| TC-HRD-003-10 | Manual | P1 | Findings log | Review before release | No open critical/serious; owners for others | AC-10 |
| TC-HRD-003-LBL | Unit | P2 | Catalogue | Every aria-label added in this task exists in both label files | Pass | All |

**Progress notes (2026-12-17)** — Automated part, first pass (jsdom axe, contrast and region rules off because jsdom cannot measure them): 0 violations on the screens built since the last pass: session requests (ADM-088), exercise masters (ADM-092), medicine slots (ADM-106), referrals (END-027), trainer plan and personal plan (ADM-084), notifications card (ADM-034), the upload dialog (ADM-114/115) and the record lab values dialog (ADM-123). Earlier screens already had axe checks (auth, shell, lists, dialogs, charts). No finding needed a fix, so the findings log is empty for this pass. NOT done, needs a real browser or device: contrast measurement (AC-5), keyboard walkthrough of the new dialogs (AC-2, AC-3 in a browser), reduced motion (AC-6), zoom and 360 px reflow (AC-7), screen-reader passes (TC-HRD-003-04, 08), and the Trainer marking checks (AC-8, the Trainer portal is not built). Left IN PROGRESS.

**Findings log, browser pass (2026-12-17, Chromium against the dev server, admin test account, read only)**

| # | Where | Criterion | Severity | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| 1 | Patient details, Records tab (and the whole patient page) | build | Critical | `record-actions.tsx` imported constants from `records-manage.ts`, which reaches `server-only` code, so the patient page failed to build in the browser (500). Vitest mocks `server-only`, so no test saw it. The same slip was made again in the new upload dialog. | Constants moved to `records-manage-rules.ts` and `records-upload-rules.ts`. New check `npm run client:check` follows imports from every client component and fails on a server-only module. |
| 2 | Shell, any list at 360 px | WCAG 1.4.10 reflow | Serious | The mobile shell grid had no column limit, so a wide table stretched the page and the top bar (scroll width 389 at 360 px). | Shell columns `minmax(0,1fr)`, smaller header padding on phones. |
| 3 | Patient details at 360 px | 1.4.10 | Serious | The header row stretched the page to 562 px. | `min-w-0` on the page grid and header. |
| 4 | "No access" and error panels | 1.3.1 / best practice | Moderate | No level-one heading on the page. | The message is now an `h1` (same look). |

Passed in the browser (real contrast included): axe 0 violations on Today, Patients, Appointments, Session requests, Medicine slots, the patient overview, Records, Profile and Activity tabs and the open Upload dialog; reflow at 360 px and 320 px; reduced motion (no looping animations); visible focus on the first 12 tab stops of the patients list; Upload dialog: focus moves in, stays trapped over 25 Tabs, Escape closes and focus returns to the button.

Not checked in the browser: the account has no access to Exercise masters, Referrals (shows the no-access panel) and the Record lab values button, so those were covered by the jsdom axe tests only; NVDA/VoiceOver passes; the Trainer portal (not built).

**Progress notes (2026-12-18)** — Automated axe pass on what was built since 2026-12-17 (jsdom, contrast and region rules off): appointment details dialog (read view with a paired visit and a past visit, Change date or time panel, Cancel panel, not-found state), appointments list (rows with the Past-visit banner, empty, failed, day view), Today (visits, search results, empty, failed) and the Admin notifications panel (mapped, unknown, read and unread rows): 0 violations, no fix needed (TC-HRD-003-01 in `appointment-details-dialog.test.tsx`, `appointments-list.test.tsx`, `admin-today.test.tsx`, `admin-notifications.test.tsx`). The booking wizard already had its axe check (TC-ADM-063-08). Not run in a browser this time: contrast, keyboard walk of the booking wizard and the new dialogs, 360 px reflow of Appointments and Today, NVDA/VoiceOver; still open from the 2026-12-17 list, plus the Trainer marking checks (Trainer portal not built). Left IN PROGRESS.

**Browser pass (2026-12-18, Chromium against the dev server, admin test account, read only)** — axe (WCAG 2 A/AA, 2.1 AA, best practice, real contrast included): 0 violations on Today, the Book appointment dialog (step 1), the notifications panel, Appointments (Upcoming, Today, Past, Cancelled), Counselling sessions (with the After the counselling session card) and the patient Activity tab. Booking dialog and notifications panel: focus moves in, stays trapped over 25 Tabs, Escape closes, and focus returns to the Book button. Reflow: no horizontal scroll at 360 px on Today, Appointments and Counselling sessions, nor at 320 px (400% zoom) on Counselling sessions. The notifications panel showed the mapped title 'New patient signed up'. Not covered: the appointment details dialog with its Change and Cancel panels, the day view and the booking steps 3 to 5 (the test clinic has no appointments, and booking further would write), NVDA and VoiceOver, and the Trainer marking checks. Still IN PROGRESS.
