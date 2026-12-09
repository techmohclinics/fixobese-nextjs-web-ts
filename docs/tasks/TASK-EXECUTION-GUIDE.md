# Task Execution Guide - how to pick up and deliver a task

For developers, QA and reviewers working on the FIXOBESE staff portals (Dietitian, Endocrinologist, Personal trainer).
Read once, then keep it open while you work. It reflects the repository as of this writing (Next.js 16, React 19, TypeScript, zod, Tailwind 4, ERPNext backend, GitLab CI, Husky + lint-staged).

Related docs: `00-README.md` (conventions, statuses, label rules) - `TRACKER.md` (all tasks and status) - `../../DEVELOPMENT_PLAN.md` (scope and decisions).

---

## 1. The 10-minute orientation

| Question | Answer |
| -------- | ------ |
| Where is the list of work? | `docs/tasks/TRACKER.md`, grouped by module and epic. |
| Where is one task? | `docs/tasks/<module>/<epic>/<ID>-<slug>.md` (for example `03-endocrinologist/e3-prescribe-titrate/END-019-...md`). |
| What does a task contain? | Meta table (status, blockers, dependencies, FRD reference), description, scope in/out, acceptance criteria (AC), checklist, UI label table, test cases. |
| What is the source of requirements? | The FRDs in `D:\fixobese\BA Docs` (staff portals) and `D:\fixobese\BA Docs\mobile` (patient app contracts). The task quotes the exact messages and limits. If task and FRD disagree, stop and raise it (section 12). |
| Which decisions override the FRDs? | Role labels Dietitian / Endocrinologist / Personal trainer; same staff auth for all three roles; OTP by WhatsApp (not SMS); archive instead of delete for in-use masters. See `00-README.md`. |
| Where do UI texts live? | Only in the label catalogue (section 6). Never hard-code user-visible text. |
| What is "done"? | Definition of Done (section 10). |

---

## 2. Choosing your next task

1. Open `TRACKER.md`. Work top-down inside the module/epic your lead assigned.
2. A task is **ready** only if all are true:
   - Status is `TO DO` (not BACKLOG, BLOCKED, WAITING EXTERNAL).
   - Every task in its **Depends on** row is `DONE` (or at least `READY FOR QA` and merged to the integration branch).
   - Its **Blocked by** row says `none`, or the stub path described in the task is acceptable (many tasks say "stub adapter until OD-1").
3. Prefer P0 over P1 over P2. Prefer tasks that unblock others (foundation first).
4. If you want a task that is `BACKLOG`, ask the lead to promote it to `TO DO` after checking its dependencies. Do not start it silently.
5. Pick one task at a time. Move it to `IN PROGRESS` (section 11).

### Recommended starting order (what is buildable today)

| Wave | Tasks | Notes |
| ---- | ----- | ----- |
| 1 (parallel, no dependencies) | FND-019 CI and test foundations, FND-002 env and session, FND-003 label enforcement, SHR-013 shared helpers, SHR-009c medicine calculation library, END-023 dose-step suite, DIE-008 diet calculations, TRN-027 marking rules | Pure code and tooling: safest to start first and they unblock everything else. |
| 2 | FND-001 API client, FND-004 components, FND-005 charts | Needs wave 1 (FND-002, FND-003). |
| 3 | FND-013 list/dialog, FND-016 link/PDF/upload, FND-007 sign-in | Sign-in runs against a stub until FND-018 (ERPNext identity contract). |
| 4 | FND-006 shell, FND-011 session, FND-012 route guards, FND-017 submit safety | Then the per-portal configuration tasks END-001, DIE-001, TRN-001. |
| 5 | Portal feature epics | Per-portal order is in each module `README.md` and epic `README.md`. |

Items marked `WAITING EXTERNAL` need ERPNext endpoint contracts (OD-1), the WhatsApp provider (OD-2) or other answers. Build the UI and a typed stub adapter where the task allows it; do not invent contracts.

---

## 3. One-time machine setup

Requirements: Node.js >= 22.22.1, npm, Git, an editor with ESLint/Prettier/TypeScript support.

```bash
git clone <gitlab-repo-url> fixobese-nextjs-web-ts
cd fixobese-nextjs-web-ts
git checkout dev            # integration branch (origin/dev); confirm with your lead
npm install                 # also installs the Husky pre-commit hook (npm "prepare" script)
cp .env.example .env.local  # then fill the values below
npm run dev                 # http://localhost:3000
```

`.env.local` (server-only values must never be prefixed `NEXT_PUBLIC_`):

| Variable | Purpose |
| -------- | ------- |
| `ERPNEXT_BASE_URL`, `ERPNEXT_API_KEY`, `ERPNEXT_API_SECRET` | Server-side ERPNext access. Get sandbox values from the lead. Never commit. Never log. |
| `ERPNEXT_AUTH_SIGN_IN_METHOD` | Whitelisted ERPNext sign-in method (default `fixobese.api.auth.sign_in`). |
| `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_ENV` | Public app URL and environment name. |
| `NEXT_PUBLIC_UI_LABEL_URL_EN` | Optional hosted label JSON; local `public/ui-labels-en.json` is the fallback. |

Sanity check before you start any task:

```bash
npm run typecheck && npm run lint && npm run format:check && npm run build
```

All four must pass on a clean checkout. If they do not, tell the lead before writing code.

Useful scripts: `npm run dev`, `build`, `lint`, `lint:fix`, `format`, `format:check`, `typecheck`. A test runner does not exist yet: it is delivered by **FND-019**. Until then, tasks list test cases that are executed manually or added as soon as the runner lands (see section 8).

---

## 4. Repository map (where code goes)

| Area | Location |
| ---- | -------- |
| Pages / routes (App Router) | `src/app/...` (root page currently hosts sign-in) |
| Same-origin API routes | `src/app/api/...` (`auth/sign-in`, `erpnext/[...path]`) |
| UI primitives | `src/components/ui/` (button, input, table, dialog, tabs, charts, ...) exported via `index.ts` |
| Feature components | `src/components/<feature>/` (for example `auth/sign-in-form.tsx`). Create `patients/`, `prescribe/`, `diet/`, `trainer/` as tasks need them. |
| Client API wrapper | `src/lib/api/client.ts` (`apiRequest`), `response.ts` (`apiSuccess`, `apiFailure`), `server.ts` (`erpNextRequest`) |
| ERPNext client (server only) | `src/lib/erpnext/client.ts` |
| Hooks | `src/hooks/` (`use-api-request.ts`, `use-ui-label.ts`) |
| Labels | `src/constants/uiLabels.ts`, `public/ui-labels-en.json`, `src/lib/ui-label-*.ts` |
| Types | `src/types/` (path alias `@/*` -> `src/*`) |
| Providers | `src/providers/` |

Conventions that follow from the task set:
- Business rules (status calculations, date math, validation limits) live in pure TypeScript modules with unit tests (for example the medicine, diet and marking calculation libraries), not inside components.
- ERPNext transport shapes are parsed with zod at the boundary and mapped to UI domain models. Components never see raw ERPNext documents.
- Privileged ERPNext credentials and calls stay in server code (route handlers, server components). Browser code calls only same-origin `/api/...` through `apiRequest`.

---

## 5. Working a task step by step

### Step 1 - Read (30-60 min, do not skip)
1. Read the whole task file. Highlight every AC, every exact message and every numeric limit.
2. Read the FRD section named in **FRD reference** (extracts of each FRD are quoted in the task; the full .docx files are in `D:\fixobese\BA Docs`).
3. Open the tasks listed in **Depends on** and look at the interfaces they promise you.
4. Note ambiguities: lines marked "Open question", "OD-..." or "(proposed)". Do not guess silently (section 12).

### Step 2 - Plan (15 min)
Write a short plan in the PR description draft: files to create/change, data flow, which labels are new, how each AC will be demonstrated. If the task is bigger than 5 dev days or touches more than one epic, ask the lead to split it.

### Step 3 - Branch
```bash
git fetch origin
git checkout dev && git pull
git checkout -b feature/<ID>-<short-slug>      # e.g. feature/END-019-issue-prescription
```
Bug fixes: `fix/<ID>-<slug>`. One task per branch, one PR per task.

### Step 4 - Build in this order
1. **Labels first.** Add every key from the task's UI label table to `src/constants/uiLabels.ts` and `public/ui-labels-en.json` (section 6). The screen cannot be built hard-coded.
2. **Types and zod schemas** for the data the task reads/writes. If the ERPNext contract is missing, define the schema and a stub adapter behind an interface; mark the stub clearly (`// STUB until OD-1`).
3. **Pure logic** (validation, calculations) with unit tests next to it.
4. **Server side**: route handler / server action with authorization (section 7), audit entry, error mapping.
5. **UI**: compose existing `src/components/ui` primitives. Handle all states: loading, empty, error, forbidden, success.
6. **Wire notifications and audit** where the task's checklist says so.
7. **Responsive and accessibility** pass (keyboard, focus, labels/errors association, contrast; phone/tablet for trainer marking).

### Step 5 - Verify your own work
Run the commands in section 9, then walk through every AC and every test case in the task and tick them off (section 8). Fix first, then open the PR.

### Step 6 - Open the PR
Use the template in section 9, link the task file, attach evidence (screenshots or short recording per AC for UI tasks, test output for logic tasks). Move the task to `READY FOR REVIEW`.

---

## 6. UI labels - the rule you will be reviewed on most

All user-visible text comes from the label catalogue. No exceptions: titles, nav, headings, field labels, placeholders, helper text, buttons, table headers and cells, tabs, chips, badges, chart text, validation messages, API-error and success messages, toasts, dialogs, empty/loading/error states, aria-labels, notification text, page metadata, session messages.

How it works in this repo:
- Keys are `UPPER_SNAKE_CASE` in `src/constants/uiLabels.ts` (`UI_LABEL`) and mirrored in `public/ui-labels-en.json` as `{ "KEY": { "type": "STRING", "value": "..." } }`. Both must be updated together.
- Read a label with `useUiLabels().getUiLabel(KEY, values)` or render with `<LabelText id="KEY" values={{...}} />` or `label-button.tsx`.
- Placeholders are `{name}` in the value and passed through `values` (never concatenate strings): `getUiLabel("AUTH_INVALID_CREDENTIALS", { count: 3 })`.
- Key naming: `<AREA>_<SCREEN>_<ELEMENT>_<SUFFIX>` with areas `COMMON, AUTH, SHELL, PATIENT, CONSULT, MEDICINE, ENDO, DIET, TRAINER, ERR, NOTIF, META` and suffixes such as `_TITLE, _LABEL, _PLACEHOLDER, _HELPER, _BUTTON, _ERROR, _EMPTY, _TOAST, _ARIA, _COLUMN, _BADGE, _TAB, _CHIP`.
- A key used by several tasks is defined once by its owner task; others reference it ("existing: KEY"). Search the catalogue before adding a key. If your task says "existing" and the key is missing, add it in the owner's naming and tell the owner.
- API errors: map error codes to label keys. Never display a raw backend message.
- Values come from the FRD wording verbatim (en dash, middle dot and quotes included). Values marked "(proposed)" in a task are not confirmed copy: implement them, flag them in the PR for BA confirmation.

Self-check before every PR:
```bash
# any JSX text or string literal that a user could see should not appear in components
grep -rnE ">[A-Za-z][^<{]{3,}<" src --include=*.tsx | grep -v LabelText   # review hits manually
```
(FND-003 adds an automated label check and a CI rule; once it exists the build fails on hard-coded text and on keys missing from the JSON.)

---

## 7. Authorization, audit and safety - mandatory for any task that reads or writes data

- **Server enforces everything.** Every read and mutation re-checks role, active status, clinic, care-team (Dietitian) or trainer assignment (Personal trainer), and record scope. Hiding a button is not authorization. Direct URLs and replayed requests must obey the same rules.
- **Do not disclose existence.** Out-of-scope patient, unknown email, unknown record: same response as "not found / generic message" as the task specifies.
- **Never show success unless the server confirmed it.** On network failure or timeout show the failure state; for timeout-after-commit use the idempotency/refresh pattern from FND-017.
- **Double submit:** disable the submit while pending and send an idempotency key where the task says so.
- **Audit:** mutations record actor, role, action, record and UTC timestamp (`YYYY-MM-DDTHH:MM:SS.SSSZ`). Never log passwords, OTPs, reset/invite tokens, attachment contents or clinical payloads.
- **Secrets:** never in client bundles, `NEXT_PUBLIC_` variables, commits, screenshots or PR text.
- **Dates and timezones:** use the shared date helpers (SHR-013) and the clinic timezone; no ad-hoc `new Date()` math for day boundaries.

---

## 8. Tests - how to satisfy the task's test table

Each task ends with a table of test cases `TC-<ID>-NN` (type Unit / Component / API / Authz / E2E / A11y / Manual, priority P0-P3) and a label test `TC-<ID>-LBL`. Every acceptance criterion is covered by at least one test case ("Covers" column).

What you do:
1. Implement automated tests for every Unit, Component, API and Authz case once the runner from FND-019 exists. Name tests with the TC ID so QA can trace them (`it("TC-END-016-03 ...")`).
2. Until FND-019 is merged, or for E2E/A11y/Manual cases, execute them by hand and record the result in the PR (table: TC ID, pass/fail, note, evidence link).
3. P0 cases are release blockers: all must pass before `READY FOR QA`.
4. Test data: synthetic patients and deterministic clock/OTP/API fixtures only. Never real patient data, never production.
5. Found an AC with no test case, or a wrong expected result? Add the case or fix the table in the task file in the same PR and mention it.

Typical case types to remember for every feature: happy path, each validation (min / max / max+1), empty state, error state, forbidden (other role, other clinic, unassigned patient, direct URL), double submit, session timeout with unsaved form, and the label test.

---

## 9. Quality gates, commits and the PR

Before pushing (Husky runs lint-staged on commit: Prettier + ESLint on staged files):
```bash
npm run typecheck
npm run lint
npm run format:check
npm run build
# plus, once FND-019 lands: npm test
```
Never bypass hooks (`--no-verify`). If a hook fails, fix the cause.

Commit messages: imperative, prefixed with the task ID.
```
END-019: issue prescription transaction with sequential RX numbers

- create dose steps per line, end overlapping step the day before new start
- idempotency key on submit; PDF failure leaves prescription issued with retry
```

PR title: `<ID>: <task title>`. PR description template:
```
## Task
Link: docs/tasks/<module>/<epic>/<ID>-<slug>.md
Status moved to: READY FOR REVIEW

## What changed
- ...

## Acceptance criteria
| AC | How verified | Evidence |
| -- | ------------ | -------- |

## Test cases
| TC | Type | Result | Notes |
| -- | ---- | ------ | ----- |

## Labels
- New keys: ... (added to uiLabels.ts and ui-labels-en.json)
- Proposed copy needing BA confirmation: ...

## Authorization / audit / notifications
- ...

## Open questions / assumptions
- OD-...

## Checklist
- [ ] typecheck, lint, format:check, build pass
- [ ] no hard-coded user-visible text
- [ ] server-side authorization verified (role, clinic/assignment, direct URL)
- [ ] audit and notifications per task checklist
- [ ] keyboard / responsive checked
```

Reviewer checklist (use the `frontend-pr-reviewer` agent or the `/code-review` skill as a first pass, then a human review):
- Every AC demonstrably met; exact FRD messages and limits.
- No hard-coded text; label keys follow naming; no duplicate keys.
- Authorization on the server; no data leaks in errors or logs.
- Types: no `any` shortcuts at trust boundaries; zod parsing present.
- Tests match the task's test table; no skipped P0 cases.
- Small, focused diff; no unrelated refactors.

CI: the GitLab pipeline syncs the branch to Bitbucket and runs the build/deploy stages (`.gitlab-ci.yml`). FND-019 adds the quality stages (typecheck, lint, format, tests, label check). A red pipeline blocks merge.

---

## 10. Definition of Done (task-level)

A task moves to `DONE` only when all are true:
- All acceptance criteria met and demonstrated.
- Checklist in the task file complete (items that truly do not apply are marked n/a with a reason).
- Every label from the catalogue, both files updated, label test passes.
- Server-enforced authorization; audit and notification behaviour verified as the task states.
- Typecheck, lint, format and build pass; every test case in the task executed and passing (P0 mandatory).
- Accessible and responsive as specified (phone/tablet for trainer marking).
- Endpoint mapping and failure behaviour documented where an adapter was built.
- No unresolved blocker hidden behind a success state; stubs are labelled and tracked by a follow-up task (or the OD that removes them).
- Product/clinical acceptance (UAT) given where the task says so (prescriptions and dose logic, macro ranges, diet plan builder, trainer marking).

---

## 11. Status workflow - who moves the task and when

| Status | Who moves it | Move when |
| ------ | ------------ | --------- |
| BACKLOG -> TO DO | Lead | Dependencies done, design/labels agreed, contract or stub agreed (Definition of Ready) |
| TO DO -> IN PROGRESS | Developer | Branch created, you start |
| IN PROGRESS -> READY FOR REVIEW | Developer | PR open, CI green, checklist ticked |
| READY FOR REVIEW -> IN REVIEW -> READY FOR QA | Reviewer | Approved and merged to the test environment |
| READY FOR QA -> QA | QA | QA starts executing the task's test cases |
| QA -> QA FAIL -> IN PROGRESS | QA | A test case failed; defect logged with TC ID and steps; dev fixes, back to READY FOR QA |
| QA -> UAT | QA | All test cases pass |
| UAT -> DONE | Product owner (clinical sign-off where required) | Accepted |
| any -> BLOCKED | Developer or lead | Internal dependency or open decision unresolved; write the blocker in the task file |
| any -> WAITING EXTERNAL | Developer or lead | ERPNext/BA/client input needed; note who was asked and when |
| any -> CANCELLED | Product owner | Dropped |

To change a status, edit the `Initial status` row in the task file in your PR (or the lead updates it), then run:
```bash
python docs/tasks/build-tracker.py     # refreshes TRACKER.md and the epic/module README tables
```
Keep the status honest: it is the single source of truth, there is no separate spreadsheet.

---

## 12. Handling blockers, ambiguity and requirement conflicts

1. **Missing ERPNext contract (OD-1):** build against the typed adapter interface with a stub and fixtures, label it, keep the task `IN PROGRESS` if the UI can be finished, and mark the contract wiring as a follow-up. If nothing useful can be built, move to `WAITING EXTERNAL` and record what is needed.
2. **Ambiguity or "(proposed)" copy:** implement the documented default, record the assumption in the PR under "Open questions", and add it to the module `README.md` open-decisions list. Do not change FRD wording silently.
3. **Conflict between FRD, mobile FRD and plan:** the order of precedence is: explicit decisions in `00-README.md` / `DEVELOPMENT_PLAN.md` > staff-portal FRD > mobile FRD. Raise it with the lead and the BA; known conflicts are listed in `DEVELOPMENT_PLAN.md` sections 10, 12 and 13.
4. **Task too big or wrongly scoped:** propose a split in the PR/chat; add new task files in the same folder using the template in `00-README.md` and rerun the tracker.
5. **A bug in another task's code:** fix it only if tiny and in scope; otherwise log a bug task (`Type: Bug`) referencing the original ID.

Open decisions (OD-1 ... OD-12) are defined in `00-README.md`; module `README.md` files list the new ones proposed by each area.

---

## 13. Portal-specific cautions

- **All portals:** role-parameterised sign-in (the existing `AUTH_SIGN_IN_SUBTITLE` and `AUTH_ROLE_FORBIDDEN` hard-code "Endocrinologist": FND-003 fixes this, do not copy the pattern). One role per account, no role/workspace/clinic picker.
- **Endocrinologist (clinical risk):** prescribing, dose steps and PDFs are patient-safety features. Prescription date math (end date, overlap, stop) must come from the tested calculation library (END-023, SHR-009c), never ad hoc. Issued prescriptions are immutable. Clinical sign-off is required before UAT. Archive, do not delete, masters in use (OD-3).
- **Dietitian:** only patients with a dietitian consult appear in Tracking, Targets and Plans (DIE-002 guard). Macro ranges are proposed defaults (OD-4). Targets are effective-dated; historical days keep the target that applied then. Food logs are read-only.
- **Personal trainer:** works only with assigned patients at authorized clinics. Marking must work on phone and tablet; test at 375 px and 768 px. Trainer cannot edit another author's exercise. Back-date window and undo cutoff come from settings (OD-6, OD-8).

---

## 14. Quick checklists

**Before I start**
- [ ] Task is `TO DO`, dependencies done, blocker field acceptable
- [ ] Read task + FRD reference + dependency interfaces
- [ ] Branch `feature/<ID>-<slug>` from `dev`
- [ ] Clean baseline: typecheck, lint, format:check, build pass

**While building**
- [ ] Labels added first (both files), no hard-coded text
- [ ] zod parsing at boundaries, stubs labelled
- [ ] Server-side authorization and non-disclosure
- [ ] Loading / empty / error / forbidden / success states
- [ ] Audit and notifications per task
- [ ] Unit tests for rules; tests named with TC IDs

**Before the PR**
- [ ] Every AC checked and evidenced
- [ ] Every test case run (P0 all green) and recorded
- [ ] Keyboard, focus, responsive (phone/tablet where required)
- [ ] Open questions and proposed copy listed
- [ ] Status row updated and tracker regenerated

**Hand-off to QA** - tell QA: environment/URL, seed users per role (Dietitian, Endocrinologist, Personal trainer, deactivated, wrong-role, locked), seed patients (in scope / out of scope / no consult / no plan), which stubs are active, and which TC IDs need manual execution.
