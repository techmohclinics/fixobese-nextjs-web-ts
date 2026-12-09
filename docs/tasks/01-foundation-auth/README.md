# 01 — Foundation, Authentication and Portal Shell (prefix FND)

Scope: everything the three staff portals (Dietitian, Endocrinologist, Personal trainer) share before any portal workflow is built: the typed ERPNext/API layer, environment and secret handling, the UI label catalogue, the design-system components and chart wrappers, the portal shell, the staff authentication and session workflows, server-side authorization, standard list/dialog behaviour, notifications panel, audit primitives, safe external link/PDF/upload primitives, submit safety, and the CI quality pipeline.

Read `00-README.md` first (statuses, template, label rules, test-case format, OD-1..OD-12). Source: `DEVELOPMENT_PLAN.md` sections 3, 4, 7, 8; Dietitian FRD sections 1-2; Endocrinologist FRD sections 1-2 and 10-11; Gym Trainer FRD v1.0 (section 1 is overridden by plan section 4: trainers use the same staff authentication).

## State of the repository at the time of writing (verified in code)

| Area | Already implemented | Remaining (covered by task) |
| ---- | ------------------- | --------------------------- |
| Sign-in UI (`src/components/auth/sign-in-form.tsx`, `src/app/page.tsx`) | Work Email + Password fields, show/hide password button, "Keep me signed in on this device" checkbox (unticked default), client zod validation (email format, min 8, letter, number), email trim + lower-case, error mapping for `invalid_credentials`/`locked`/`deactivated`/`role_forbidden`, loading/disabled submit, links to `/forgot-password` and `/activate-invite`, redirect to `/verify` | Role parameterisation (subtitle and wrong-role text hard-code "Endocrinologist"), no role-specific entry route, `/verify`, `/forgot-password`, `/activate-invite` pages do not exist, post-reset and timeout banners, keep-signed-in has no server effect, audit of failures (FND-007, FND-015, FND-018) |
| Sign-in route (`src/app/api/auth/sign-in/route.ts`) | Zod request validation, call to ERPNext method `ERPNEXT_AUTH_SIGN_IN_METHOD`, zod parse of result union, `fixobese_auth_challenge` httpOnly + sameSite strict cookie, status mapping 401/423/403/502/503 | Cookie has no max-age/expiry, no role claim in request, no rate limiting, no audit, contract is a guess (FND-018, OD-1, OD-7) |
| API client (`src/lib/api/client.ts`, `src/hooks/use-api-request.ts`, `src/types/api.ts`, `src/lib/api/response.ts`) | Same-origin guard, `ApiEnvelope`, `ApiClientError`, params/body serialisation, `AbortError` passthrough, `useApiRequest` with last-request-wins state | Hard-coded English messages in `client.ts`, no zod response parsing, no timeouts, no retry policy, no normalised error kinds, no idempotency keys (FND-001, FND-017) |
| ERPNext server client (`src/lib/erpnext/client.ts`, `src/env.ts`) | `server-only`, token auth header, `erpNextRequest`, `getERPNextResource`, `callERPNextMethod`, zod-validated env with `ERPNEXT_*` and `NEXT_PUBLIC_*` | Raw ERPNext error text is forwarded in `ERPNextError.message`, no timeouts, no session propagation (per-user), no adapter layer, no secret hygiene checks (FND-001, FND-002) |
| Labels (`src/constants/uiLabels.ts`, `public/ui-labels-en.json`, `src/hooks/use-ui-label.ts`, `src/lib/ui-label-messages.ts`) | `UI_LABEL` typed keys, JSON mirror, `getUiLabel(key, values)`, `LabelText`, `LabelButton`, fallback to constants | Existing keys do not use the AREA_ prefix convention (`BUTTON_SAVE`, `VALIDATION_REQUIRED`, `FIELD_EMAIL_LABEL`, `PAGE_NOT_FOUND_TITLE`, `ERROR_PAGE_TITLE`), no sync/missing-key check, no hard-coded-string lint, role-hard-coded keys (FND-003) |
| UI components (`src/components/ui/*`) | alert, avatar, badge, breadcrumb, button, card, charts (Bar/Line/Donut), checkbox, chip, date-picker, date-range-picker, dialog, empty-state, field, input, label-button, label-text, loader, progress, range-picker, select, separator, skeleton, switch, table, tabs, tag, text-field, textarea, timeline; showcase at `/components` | segmented control, pager, drawer, confirmation, file upload, toast, sortable table, password-toggle component, sparkline, ring, target-line/red-marker/line-break charts, a11y verification (FND-004, FND-005) |
| Shell, routing, guards | `src/app/error.tsx`, `global-error.tsx`, `not-found.tsx` only. No middleware, no portal layouts, no session | FND-006, FND-011, FND-012 |
| Tooling (`package.json`) | `typecheck`, `lint`, `format:check`, husky + lint-staged | No unit/component/E2E test runner, no CI workflow beyond the sync commit, no fixtures (FND-019) |

## Naming note applied to all tasks

README label keys use `<AREA>_<SCREEN>_<ELEMENT>` with `COMMON_*` for shared strings. The current catalogue pre-dates this (for example `BUTTON_SAVE`, `FIELD_EMAIL_LABEL`, `VALIDATION_REQUIRED`). FND-003 renames them to the README convention in one pass (old key -> new key table below). Until FND-003 is merged, tasks that say "existing: COMMON_BUTTON_SAVE" mean the key introduced by that rename.

## Role naming used in this file

UI says **Dietitian**, **Endocrinologist**, **Personal trainer**. FRD synonyms (Nutritionist, Gym coach, Gym trainer) appear only in the catalogue mapping table in FND-003 and never in rendered UI.

## Epics and order

### Epic A — Platform foundation
Goal: a typed, safe, testable base that every later task builds on: API/ERPNext adapter layer, environment mapping and secret hygiene, label catalogue enforcement, and the CI pipeline that keeps them honest.
Tasks: FND-001, FND-002, FND-003, FND-018, FND-019.

### Epic B — Design system and charts
Goal: the accessible, light-mode-only component set (including the standard list pattern and dialog pattern) and chart wrappers that the FRDs reuse on every screen.
Tasks: FND-004, FND-005, FND-013, FND-016.

### Epic C — Portal shell and notifications
Goal: one shell for three portals driven by per-role navigation config, with top bar, notifications bell/panel and audit/activity rendering.
Tasks: FND-006, FND-014, FND-015.

### Epic D — Staff authentication, session and authorization
Goal: one staff sign-in flow (work email + password + WhatsApp OTP) for all three roles, invite activation, password reset, 30-minute idle timeout, and server-side role/clinic/care-team/trainer scope enforcement.
Tasks: FND-007, FND-008, FND-009, FND-010, FND-011, FND-012.

### Epic E — Submit safety
Goal: no duplicate, lost or falsely successful writes.
Tasks: FND-017.

### Dependency and order summary

| Order | Task | Title | Initial status | Depends on | Blocked by |
| ----- | ---- | ----- | -------------- | ---------- | ---------- |
| 1 | FND-019 | CI quality pipeline | TO DO | none | none |
| 1 | FND-002 | Environment mapping, session propagation, secret hygiene | TO DO | none | none |
| 1 | FND-003 | UI label catalogue enforcement | TO DO | none | none |
| 2 | FND-001 | Typed API client, error envelope, ERPNext adapter layer | TO DO | FND-002, FND-003 | contract part: OD-1 (stub until then) |
| 2 | FND-004 | Design-system component library | TO DO | FND-003 | none |
| 2 | FND-005 | Chart wrappers | TO DO | FND-003, FND-004 | none |
| 2 | FND-018 | Staff identity data contract | WAITING EXTERNAL | FND-001 | OD-1, OD-2, OD-7 |
| 3 | FND-013 | Standard list and dialog behaviour | TO DO | FND-004 | none |
| 3 | FND-016 | Safe link opener, PDF viewer, upload primitive | TO DO | FND-004, FND-001 | none (PDF endpoint: OD-1) |
| 3 | FND-017 | Submit safety | BACKLOG | FND-001, FND-004 | none |
| 3 | FND-007 | Staff sign-in screen | TO DO | FND-003, FND-004, FND-001 | wiring to real ERPNext: FND-018 |
| 4 | FND-011 | Session lifecycle | BACKLOG | FND-007, FND-001 | cookie/session model: OD-7 |
| 4 | FND-012 | Route guards, RBAC, server-side scope | BACKLOG | FND-011, FND-001 | scope source of truth: OD-1 |
| 4 | FND-006 | Portal shell | BACKLOG | FND-004, FND-003, FND-012 | none |
| 5 | FND-008 | WhatsApp OTP verification | WAITING EXTERNAL | FND-007, FND-018 | OD-2, OD-7 |
| 5 | FND-009 | Forgot / reset password | BACKLOG | FND-007, FND-018 | FND-018 |
| 5 | FND-010 | Invite activation | BACKLOG | FND-009, FND-018 | FND-018 |
| 5 | FND-015 | Audit trail primitives | BACKLOG | FND-001, FND-004 | audit semantics: OD-1 |
| 5 | FND-014 | Notifications panel and bell | BACKLOG | FND-006, FND-001 | notification contract: OD-1 |

## Open questions raised in this file (proposed new decisions)

- OD-new-A Portal entry URLs: one sign-in route per role (for example `/dietitian/sign-in`) or a single host per portal. The sign-in screen is role-parameterised, so the role must be known before the account is submitted. Needed by FND-007, FND-011, FND-012.
- OD-new-B Idle-timeout warning: FRD only specifies the sign-out message at 30 minutes; no "you will be signed out" warning is specified. Proposal: none (do not invent). Needed by FND-011.
- OD-new-C Exact copy for states the FRDs do not word (WhatsApp delivery failure, forbidden page, offline banner, conflict messages). Those are marked "(proposed)" in label tables and need BA/product sign-off.
- OD-new-D Singular grammar for "N attempts left." (FRD wording is used verbatim, so N=1 reads "1 attempts left.").



## Traceability (FRD section -> task IDs)

| FRD / plan reference | Requirement | Task IDs |
| -------------------- | ----------- | -------- |
| Dietitian 1.1, Endocrinologist 1.1 | Sign-in fields, validations, exact messages, attempts, lock, deactivated, wrong role, audit | FND-007, FND-003, FND-015, FND-018 |
| Dietitian 1.2, Endocrinologist 1.2 | 2-Step Verification (WhatsApp per plan), masked number, 6 boxes, 10 min, 30 s resend | FND-008, FND-018 |
| Dietitian 1.3, Endocrinologist 1.3 | Forgot/reset password, 30 min single-use token, lock cleared | FND-009, FND-018 |
| Dietitian 1.4, Endocrinologist 1.4 | Invite activation | FND-010, FND-018 |
| Dietitian 1.5, Endocrinologist 1.5 | 30-min idle timeout, discard unsaved, log out | FND-011, FND-006, FND-017 |
| Dietitian 2.1, Endocrinologist 2.1, Trainer 2.1 | Sidebar, profile card, clinic status, groups, collapse | FND-006 |
| Dietitian 2.2, Endocrinologist 2.2 | Top bar: breadcrumb, bell, role chip, avatar | FND-006, FND-014 |
| Dietitian 2.3, Endocrinologist 2.3 | Notifications panel | FND-014 |
| Dietitian 2.4, Endocrinologist 2.4 | List and dialog behaviour | FND-013, FND-004 |
| Dietitian/Endocrinologist 2 "light mode only" | No theme toggle | FND-004 |
| Endocrinologist 10 | Audit format YYYY-MM-DDTHH:MM:SS.SSSZ | FND-015 |
| Endocrinologist 11 / Dietitian permissions | Role/scope restrictions | FND-012 |
| Trainer FRD 1 (mobile + code flow) | Overridden by plan section 4: same staff auth | FND-007..FND-011 (no task for dropped items) |
| Trainer FRD 1.2 | Revocation -> standard deactivation/session revocation | FND-011, FND-012 |
| Plan 3.5, README labels rule | Typed label catalogue + checks | FND-003, FND-019 |
| Plan 3.6, section 7 | Typed API client, env mapping, session propagation, errors, timeouts, retry | FND-001, FND-002, FND-018 |
| Plan 3.2 | Component library | FND-004, FND-005, FND-016 |
| Plan section 6 | Double submit, timeout after commit, stale data, lost network, partial save | FND-017 |
| Plan section 8 | CI, deterministic fixtures, synthetic patients | FND-019 (suites in HRD) |

Requirements not turned into tasks / flagged:
- Idle-timeout warning before sign-out: not in FRDs (OD-new-B), no task.
- Trainer FRD v1.0 section 1 items (mobile number, location, front-desk code, 12-hour session, code-request lockout): intentionally dropped per plan section 4 (OD-12 for BA re-issue).
- Exact copy for WhatsApp delivery failure, forbidden page, offline/conflict messages: marked "(proposed)" in label tables (OD-new-C, OD-2).
- Portal entry URL structure (needed for the role-parameterised sign-in and guards): OD-new-A.
- "1 attempts left." grammar: OD-new-D.
- Password history/breached-password rules: not in FRDs, left to backend (FND-009 AC-6).

<!-- EPIC_TABLE:START -->
## Epics and tasks in this module

| Epic | Tasks | Test cases | Status mix |
| ---- | ----- | ---------- | ---------- |
| [A — Platform foundation](a-platform-foundation/README.md) | 5 | 53 | 1 WAITING EXTERNAL · 4 READY FOR REVIEW |
| [B — Design system and charts](b-design-system-and-charts/README.md) | 4 | 56 | 4 READY FOR REVIEW |
| [C — Portal shell and notifications](c-portal-shell-and-notifications/README.md) | 3 | 35 | 1 BACKLOG · 2 READY FOR REVIEW |
| [D — Staff authentication, session and authorization](d-staff-authentication-session-and-authorization/README.md) | 6 | 84 | 4 BACKLOG · 1 TO DO · 1 WAITING EXTERNAL |
| [E — Submit safety](e-submit-safety/README.md) | 1 | 11 | 1 BACKLOG |
<!-- EPIC_TABLE:END -->
