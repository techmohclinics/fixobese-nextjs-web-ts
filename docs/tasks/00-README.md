# FIXOBESE Staff Portals — Task Backlog

> Open items across the Foundation epics are collected in [PENDING.md](PENDING.md). The ERP API guide of 2026-12-14 and its effect on the tasks: [ERP-API-IMPACT.md](ERP-API-IMPACT.md), [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

Source of truth for scope: `DEVELOPMENT_PLAN.md` (repo root) and the FRDs in `D:\fixobese\BA Docs` (staff portals) and `D:\fixobese\BA Docs\mobile` (patient app contracts).
This folder holds the work breakdown. Every task is self-contained: description, acceptance criteria, checklist, UI labels, test cases.

## Files

| File | Epic area | ID prefix |
| ---- | --------- | --------- |
| `01-foundation-auth-shell.md` | Platform foundation, auth, shell, shared components | FND |
| `02-shared-patient-surfaces.md` | Shared patient list/details/consultations/medicines views | SHR |
| `03-endocrinologist-portal.md` | Endocrinologist portal | END |
| `04-dietitian-portal.md` | Dietitian portal | DIE |
| `05-personal-trainer-portal.md` | Personal Trainer portal | TRN |
| `06-hardening-release.md` | Cross-portal hardening, a11y, performance, UAT, release | HRD |
| `07-admin/` | Admin / Support (front desk) portal | ADM |
| `07-task-tracker.md` | Module- and epic-wise tracker with status counts (generated) | all |
| `tasks.csv` | Flat task list for Excel/Sheets/import (generated) | all |
| `TASK-EXECUTION-GUIDE.md` | How to pick up, build, test, review and close a task (start here as a developer) |
| `build-tracker.py` | Regenerates the two files above from the task files | - |

## Decisions already made (apply to every task)

- Roles in UI: **Dietitian**, **Endocrinologist**, **Personal trainer** (FRDs say "Gym coach/Gym trainer/Nutritionist"; map them in the label catalogue only).
- All three staff roles authenticate the same way: work email + password, then a 6-digit OTP delivered by **WhatsApp** to the registered mobile number (overrides FRD "SMS"; OTP expires in 10 min; resend after 30 s invalidates previous code). Personal trainer does NOT use the FRD v1.0 mobile + front-desk-code flow.
- Authorization is enforced server-side on every read and mutation (role, active status, clinic, care-team/trainer assignment). Hiding a button is never authorization.
- In-use master deletion: archive/deactivate instead of delete until the client confirms.
- Backend is ERPNext. Endpoint contracts are pending, so tasks that call ERPNext use typed adapters against a contract placeholder and are marked `WAITING EXTERNAL` for the contract piece.
- Never show a success state unless the server confirmed it.
- **Responsive range (decided 2026-12-17): every portal screen works from phone to desktop, and tablets (768 px portrait and 1024 px landscape) are a supported size.** Below 1024 px the side menu becomes a drawer; the page must never scroll sideways except inside a data table; buttons are 40 px high (44 px on Trainer marking, which is a phone and tablet screen). Every new screen is checked at 360, 768 and 1024 px before it is marked READY FOR REVIEW (see `RESPONSIVE-CHECK.md`).

## UI labels rule (mandatory, every task)

Existing mechanism in this repo: keys live in `src/constants/uiLabels.ts` (`UI_LABEL`, UPPER_SNAKE_CASE) and are mirrored in `public/ui-labels-en.json` as `{ "KEY": { "type": "STRING", "value": "..." } }`. Components read them through `useUiLabels().getUiLabel(key, values)` or `<LabelText id=... />` / `label-button.tsx`. Placeholders use `{name}` and are filled via the `values` argument.

1. No user-visible string may be hard-coded in components, hooks, providers, middleware, route metadata or API handlers. This includes titles, nav, headings, field labels, placeholders, helper text, buttons, table headers and cells, tabs, chips, badges, chart text, validation, API-error and success messages, toasts, dialogs, empty/loading/error states, aria-labels, notification text, metadata and session messages.
2. Each task has a **UI labels** table listing every key the task introduces with its English value (FRD wording is the baseline). Add each key to BOTH `uiLabels.ts` and `ui-labels-en.json`.
3. Key naming: `<AREA>_<SCREEN>_<ELEMENT>` where AREA is one of `COMMON`, `AUTH`, `SHELL`, `PATIENT`, `CONSULT`, `MEDICINE`, `ENDO`, `DIET`, `TRAINER`, `ADMIN`, `ERR`, `NOTIF`, `META`. Suffixes: `_TITLE`, `_SUBTITLE`, `_LABEL`, `_PLACEHOLDER`, `_HELPER`, `_BUTTON`, `_ERROR`, `_EMPTY`, `_TOAST`, `_ARIA`, `_COLUMN`, `_BADGE`, `_TAB`, `_CHIP`.
4. A key shared by more than one task is defined once in the owning task and referenced ("existing: KEY") elsewhere. Do not redefine.
5. Dynamic text uses `{placeholders}` (for example `{count}`, `{patient}`, `{date}`); never string concatenation.
6. API errors map error codes to label keys; raw backend messages are never displayed.
7. Every task includes a label test case (see TC-LBL pattern below).

## Statuses

Names match the OpenProject instance (`list_statuses`) so the backlog can be imported later.

| Status | Meaning | Enter when | Exit when |
| ------ | ------- | ---------- | --------- |
| BACKLOG | Defined, not scheduled | Task written | Scheduled into a sprint and dependencies understood |
| TO DO | Ready to start | Definition of Ready met (see below) | Developer picks it up |
| IN PROGRESS | Being built | Branch created | All checklist items done and PR opened |
| READY FOR REVIEW | PR open | CI green | Review approved (use IN REVIEW while reviewing) |
| READY FOR QA | Merged to the test environment | Review approved and merged | QA starts |
| QA | Test cases being executed | QA picked it up | All test cases pass → UAT, any fail → QA FAIL |
| QA FAIL | Defects found | A test case failed | Fix merged → READY FOR QA |
| UAT | Product/clinical acceptance | QA passed | Product owner accepts → DONE |
| DONE | Accepted and closed | UAT passed, Definition of Done met | — |
| BLOCKED | Cannot proceed | Internal dependency or open decision unresolved | Blocker removed |
| WAITING EXTERNAL | Needs ERPNext/BA/client input | Contract or answer pending | Input received |
| CANCELLED | Dropped | Product owner decision | — |

Every task states its **Initial status** (BACKLOG, TO DO, BLOCKED or WAITING EXTERNAL) and, where not TO DO/BACKLOG, the exact blocker.

### Definition of Ready
Design/labels agreed, role/clinic/care-team rules known, endpoint contract (or agreed stub) available, dependencies done or stubbed, test data identified.

### Definition of Done
All acceptance criteria met; checklist complete; server-enforced authorization; audit and notification behaviour verified; every label from the catalogue; typecheck, lint and tests pass; all test cases in the task executed and passing; accessible and responsive as specified; no unresolved blocker hidden behind a success state.

## Task template

```
### <ID> — <Title>
| Field | Value |
| Epic | ... | Portal | ... | Type | Feature/Task/Spike/Bug | Priority | P0–P3 |
| Initial status | ... | Blocked by | none / OD-n / contract |
| Depends on | IDs | FRD reference | file § |
**Description** — what and why
**Scope** — In / Out
**Acceptance criteria** — AC-1 Given/When/Then ... (numbered, testable, FRD exact messages quoted)
**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs
**UI labels** — table: Key | English value | Where used
**Test cases** — table: TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers
```

Test case ID format: `TC-<TASKID>-NN` (for example `TC-END-012-03`). Label test: `TC-<TASKID>-LBL` — "every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check".
Test types: Unit, Component, API (contract/integration), Authz, E2E, A11y, Manual/UAT. Priorities: P0 blocker for release, P1 high, P2 medium, P3 low.
Every acceptance criterion must be covered by at least one test case, and every task must include at least: one happy path, one validation/negative path, one authorization case (where data or actions are scoped), one empty/error state, and the label test.

## Open decisions referenced by tasks

OD-1 ERPNext endpoint contracts and error envelope · OD-2 WhatsApp OTP provider/template/fallback · OD-3 In-use master deletion policy · OD-4 Macro ranges confirmation · OD-5 Medication adherence display · OD-6 Clinic timezone, idle-activity definition, undo/back-date settings source · OD-7 Identity/OTP ownership (ERPNext vs other) · OD-8 Admin Activity & Exercise FRD settings (default plan length, ending-soon, inactivity days, back-date window) · OD-9 Scheduled patient pushes owner (dose change, plan ending, package ending) · OD-10 E1/E2 availability/session-date specs · OD-11 Referral destinations & patient push contract · OD-12 Trainer FRD update by BA.
