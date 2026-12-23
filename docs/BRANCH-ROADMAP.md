# Branch map and merge roadmap

Written 2026-12-18. The work of `feature/platform-foundation` (147 commits) is split into a **stack** of
feature branches. Each branch is built on the one before it, so the tip of the stack has exactly the same files
as `feature/platform-foundation`. Nothing is pushed and nothing is merged into `dev` or `main` yet.

## The stack (merge in this order)

Each branch contains only its own commits; it needs every branch above it. "Size" is against the branch before it.

| # | Branch | What it holds | Commits | Size |
|---|--------|---------------|--------:|------|
| 1 | `feat/fnd-foundation` | Project setup, API client and ERP adapter, labels catalogue, design system, shell and themes, staff sign-in and session, notifications, audit helpers, idle timeout | 36 | 248 files |
| 2 | `feat/shr-patient-core` | Shared patient domain, patient list, details shell, overview cards, medicines tab, consultations | 18 | 71 files |
| 3 | `feat/end-endocrinologist` | Endocrinologist portal config, prescribe and titrate, masters (dosage forms, durations, dosage, medications, lab tests) | 10 | 56 files |
| 4 | `feat/adm-foundation-and-add-patient` | Admin menu and clinic context, one set of URLs for every role, Add patient | 8 | 82 files |
| 5 | `feat/shr-end-erp-v2-flags-and-readings` | ERP guide v2 adoption, wellbeing flags list, body-fat and muscle readings, score history | 5 | 41 files |
| 6 | `feat/adm-patients-assessment-profile` | App link, assessment record (sections 1 to 7, review, save), profile, health data, wellbeing history, packages master | 17 | 68 files |
| 7 | `feat/adm-food-log-and-diet` | Food log tab, week summary, custom foods, diet plan, diet templates | 5 | 23 files |
| 8 | `feat/adm-scheduling` | Appointments list, details, outcome, change and cancel, day view, booking dialog, online links, counselling sessions, Today home, after-counselling card | 11 | 58 files |
| 9 | `feat/adm-records-medicines-packages` | Records tab (view, rename, move, delete, upload), medicines gating, prescription masters, packages card, medicine slots, consent card, lab values | 10 | 73 files |
| 10 | `feat/adm-activity-and-plans` | Activity tab trainer line, assign trainer, session requests queue, activity masters, trainer plan view | 6 | 65 files |
| 11 | `feat/end-composition-and-referrals` | Endocrinologist screen composition, dose engine, referrals | 2 | 18 files |
| 12 | `feat/adm-erp-v3-v4-adoption` | KPI strip, denied-call audit, end and extend plan, plan filter on the patient list, Activity header, day view, week grid, exercise log, v4 fields | 5 | 52 files |
| 13 | `chore/hardening-a11y-responsive-labels` | Placeholder rule on every input, label audit, axe checks, client-import check, responsive fixes | 5 | 40 files |
| 14 | `chore/reconcile-shared-files` | One commit that makes 13 shared files (labels, patient details, nav, tests) identical to the final state | 1 | 13 files |
| 15 | `docs/project-docs-and-erp-notes` | Task backlog, tracker, ERP digests and answers, completed-work report, development plan | 1 | 362 files |

`feature/platform-foundation` is untouched and remains the full reference. `git diff docs/project-docs-and-erp-notes feature/platform-foundation`
is empty.

## Which branch goes to `dev` first

The first four are a safe first release: they give a working sign-in, shell and the two main patient screens, and
they need no ERP endpoint that is still missing.

**Wave 1: the base (merge first, in order)**
1. `feat/fnd-foundation`: everything else needs it.
2. `feat/shr-patient-core`: shared patient screens used by every role.
3. `feat/end-endocrinologist`: self-contained clinical screens; the Endocrinologist portal can be tested alone after this.

**Wave 2: Admin / Support core**
4. `feat/adm-foundation-and-add-patient`: Admin menu, clinic scope, flat URLs. Changes URLs for all roles, so tell testers.
5. `feat/shr-end-erp-v2-flags-and-readings`
6. `feat/adm-patients-assessment-profile`: the biggest Admin piece; needs the ERP assessment endpoints.
7. `feat/adm-food-log-and-diet`

**Wave 3: Admin scheduling, records and activity**
8. `feat/adm-scheduling`: booking stops at step 3 until the ERP adds the practitioners list and appointment types.
9. `feat/adm-records-medicines-packages`: uploads need the storage CORS setup on the ERP side before they work on staging.
10. `feat/adm-activity-and-plans`
11. `feat/end-composition-and-referrals`

**Wave 4: guide v3/v4 features and hardening**
12. `feat/adm-erp-v3-v4-adoption`: needs the ERP at guide v4 (`common-dev f7c9945` or later).
13. `chore/hardening-a11y-responsive-labels`
14. `chore/reconcile-shared-files`: always merged together with the branch before it.
15. `docs/project-docs-and-erp-notes`: can merge at any time; it only touches `docs/` and `DEVELOPMENT_PLAN.md`.

## Going forward: every change lands twice (from 2026-12-18)

No more separate split work. Each task is committed once on the working branch and then carried to its feature branch.

1. Commit the task on `feature/platform-foundation` as today (one task id per commit, tests and docs included).
2. Carry the same commit to the feature branch that owns the area (table below):
   `git checkout <feature-branch>`, `git cherry-pick <hash>`, push.
3. If the owning branch is not the last one in the stack, also cherry-pick onto each branch after it, so every later branch still contains it.
4. Update this file when a branch is added, renamed, or its merge status changes (merged to `dev`, MR number), then commit it on `docs/project-docs-and-erp-notes` as well.
5. Docs-only commits (`docs/tasks/*`, tracker, this file) go to `docs/project-docs-and-erp-notes` only.

| Area of the task | Branch that owns it |
|------------------|---------------------|
| FND-* (shell, sign-in, session, labels, API client) | `feat/fnd-foundation` |
| SHR-* shared patient screens | `feat/shr-patient-core` |
| END-* endocrinologist | `feat/end-endocrinologist`, `feat/end-composition-and-referrals` |
| ADM add patient, menu, clinic scope | `feat/adm-foundation-and-add-patient` |
| ADM assessment, profile, health data, packages master | `feat/adm-patients-assessment-profile` |
| ADM food log, diet | `feat/adm-food-log-and-diet` |
| ADM appointments, booking, counselling, Today | `feat/adm-scheduling` |
| ADM records, medicines, medicine slots, consent card | `feat/adm-records-medicines-packages` |
| ADM activity tab, trainer, session requests, plans | `feat/adm-activity-and-plans` |
| ERP guide v3/v4 adoption | `feat/adm-erp-v3-v4-adoption` |
| Accessibility, responsive, label audits | `chore/hardening-a11y-responsive-labels` |
| A brand-new area | a new `feat/<area>-<topic>` branch at the end of the stack, added to the table above |

Hub files (`src/constants/uiLabels.ts`, `public/ui-labels-en.json`, `patient-details.tsx`, `src/nav/admin.ts`) conflict on cherry-pick:
keep both sides, then run `npx tsc --noEmit` and `npm run labels:check` on that branch.

## Rules while the stack is not merged

- A fix for a feature goes on that feature's branch, then is carried to the branches above it (cherry-pick or rebase).
- New work starts on a new branch from the tip of the stack and is named for its area, for example `feat/adm-<topic>`.
- Keep one task id per commit: `feat(ADM-086): ...`.
- Hub files that every feature adds to (`src/constants/uiLabels.ts`, `public/ui-labels-en.json`,
  `src/components/patient/patient-details.tsx`, `src/nav/admin.ts`) will conflict again when a middle branch changes.
  Resolve by keeping both sides, then run `npm run labels:check` and `npx tsc --noEmit`.
- Each branch should pass `tsc`, `eslint`, `npm run test:names`, `npm run client:check` and `vitest` before its merge request.
  The middle branches carry an approximate copy of the hub files (see `chore/reconcile-shared-files`); if a middle branch does not
  compile on its own, merge it together with the next one.

## Risks to know about

- The split was done by commit, not by file. Two features share some files, so a middle branch can reference a prop or label
  that arrives in a later branch. The per-branch typecheck results are in the table below.
- Typecheck errors per branch (`npx tsc --noEmit`, 2026-12-18):

  | Branch | Errors |
  |--------|-------:|
  | `feat/fnd-foundation`, `feat/shr-patient-core`, `feat/end-endocrinologist` | 0 |
  | `feat/adm-foundation-and-add-patient`, `feat/shr-end-erp-v2-flags-and-readings`, `feat/adm-patients-assessment-profile` | 1 each |
  | `feat/adm-food-log-and-diet` | 18 |
  | `feat/adm-scheduling` | 13 |
  | `feat/adm-records-medicines-packages` | 12 |
  | `feat/adm-activity-and-plans`, `feat/end-composition-and-referrals`, `feat/adm-erp-v3-v4-adoption` | 2 each |
  | `chore/hardening-a11y-responsive-labels` | 1 |
  | `chore/reconcile-shared-files` and `docs/project-docs-and-erp-notes` | 0 |

  So waves 1 is clean. From branch 4 on, merge each wave as one merge request (or fix the few errors first); the
  wave-end branch is clean once `chore/reconcile-shared-files` is included.
- Merging a middle branch alone is only safe when its typecheck is clean.
- `chore/reconcile-shared-files` exists only because of this; if the stack is merged in one go it changes nothing.
