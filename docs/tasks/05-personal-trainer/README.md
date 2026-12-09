# 05 — Personal Trainer Portal (TRN)

Source of truth: `Gym_Trainer.txt` (FRD v1.0, Nov 17 2026) except section 1 (sign-in), which is **replaced** by the decision in `DEVELOPMENT_PLAN.md` section 4; `m1.txt` (Activity & Exercise mobile FRD, what the patient sees and the shared rules); `DEVELOPMENT_PLAN.md` sections 2, 3, 4, 5.C, 6, 8, 12.4, 13.
UI role label is **Personal trainer** (the FRD says Gym trainer / Gym coach; that mapping lives only in the label catalogue).

## Decisions that apply to every TRN task

- **Sign-in is the shared staff flow** (work email + password + 6-digit WhatsApp OTP, forgot/reset, invite activation, lockout, 30-minute idle timeout). FRD section 1 (mobile number, location picker, front-desk code, 12-hour session, code-request lockout, trainer code revocation) is DROPPED: no tasks exist for it. Account deactivation ends sessions (standard behaviour, owned by FND-011).
- **Clinic context** is derived from the account's clinic assignments. There is no clinic or location picker anywhere. A trainer with more than one authorized clinic sees patients of all authorized clinics, each row showing its clinic; the page header shows the patient's clinic.
- **Settings owned by Super-admin are read, never defined, by the portal (OD-8):** Default plan length (4), "Ending soon" warning period, inactivity day count, back-dated marking window (default 2 days per m1.txt 4.5), Undo window (default end of the same local day), Personal plan on/off, Workout focus master. Until the settings contract exists the portal uses the documented defaults in the table below, read through one `trainerSettings` service (TRN-030) so that switching to real values touches one file.
- Server-side authorization on every read and mutation (role, active status, clinic, trainer assignment). Out-of-scope records answer as "not found" without disclosing existence.
- Never show success unless the server confirmed it. Patient-facing text (push messages, tags, banners) is defined by the patient app and referenced here by exact string.
- Today/date logic always uses the **clinic timezone** (OD-6). Tests use a deterministic clock.

### Documented defaults used until Super-admin settings are available (OD-8, OD-6)

| Setting | Documented default | Source of default |
| ------- | ------------------ | ----------------- |
| Default plan length | 4 weeks | FRD 5.1 |
| Back-dated marking window | 2 days (yesterday and the day before) | m1.txt 4.5 |
| Undo window | end of the same local day | FRD 6.1, DEVELOPMENT_PLAN 13.1 #3 |
| Personal plan on/off | On | assumption, confirm OD-8 |
| "Ending soon" warning period | 7 days before plan end date | ASSUMPTION - FRD gives no number; confirm OD-8 |
| Inactivity alert day count | 3 planned days | ASSUMPTION - FRD gives no number; confirm OD-8 |
| Workout focus master | none (no fallback list; Plan builder shows empty-focus state) | OD-8 |

## Order and dependency summary

| ID | Title | Epic | Initial status | Depends on |
| -- | ----- | ---- | -------------- | ---------- |
| TRN-001 | Personal trainer portal configuration | T1 | TO DO | FND-003, FND-006, FND-007, FND-012 |
| TRN-002 | Trainer scope service | T1 | TO DO (stub adapter) | FND-001, FND-012, TRN-001 |
| TRN-003 | Trainer sign-in adoption and verification | T1 | WAITING EXTERNAL (OD-1, OD-12) | FND-007..FND-011, TRN-001 |
| TRN-004 | Today list | T2 | BACKLOG | TRN-002, TRN-027, TRN-030 |
| TRN-005 | Alerts panel | T2 | BACKLOG | TRN-004, TRN-029, TRN-030 |
| TRN-006 | My Patients list | T3 | BACKLOG | TRN-002, TRN-027, FND-013 |
| TRN-007 | Patient workout page header | T3 | BACKLOG | TRN-002, SHR-003, SHR-008 |
| TRN-008 | Today tab and set log | T3 | BACKLOG | TRN-007, TRN-027 |
| TRN-009 | Plan tab and Past plans | T3 | BACKLOG | TRN-007 |
| TRN-010 | Personal Plan tab and Copy into plan | T3 | BACKLOG | TRN-007, TRN-015 |
| TRN-011 | Progress tab | T3 | BACKLOG | TRN-007, TRN-027, FND-005 |
| TRN-012 | Exercise library list and view | T4 | BACKLOG | TRN-002, FND-013 |
| TRN-013 | New exercise | T4 | BACKLOG | TRN-012 |
| TRN-014 | Plan details form | T5 | WAITING EXTERNAL (OD-8 default length) | TRN-002, FND-017 |
| TRN-015 | Weeks and days | T5 | WAITING EXTERNAL (OD-8 focus master) | TRN-014 |
| TRN-016 | Add exercises picker | T5 | BACKLOG | TRN-015, TRN-012, TRN-013 |
| TRN-017 | Exercise row fields and tracking rules | T5 | BACKLOG | TRN-016 |
| TRN-018 | Copy and reuse | T5 | BACKLOG | TRN-017 |
| TRN-019 | Draft, Preview and Publish | T5 | BACKLOG | TRN-017, TRN-029 |
| TRN-020 | Edit published plan | T5 | BACKLOG | TRN-019, TRN-027 |
| TRN-021 | End plan and Extend plan | T5 | BACKLOG | TRN-019 |
| TRN-022 | Admin/Super-admin edits on trainer's behalf | T5 | WAITING EXTERNAL (OD-1, Admin FRD) | TRN-020, TRN-005 |
| TRN-023 | Marking screen layout and set table | T6 | BACKLOG | TRN-002, TRN-027 |
| TRN-024 | Mark all as planned and Save as marked | T6 | BACKLOG | TRN-023, TRN-030 |
| TRN-025 | Undo trainer marking | T6 | WAITING EXTERNAL (OD-6, OD-8 undo window) | TRN-024 |
| TRN-026 | Other dates (back-dated window) | T6 | WAITING EXTERNAL (OD-8 window) | TRN-023 |
| TRN-027 | Marking data rules and progress library | T6 | TO DO | none (pure TypeScript) |
| TRN-028 | Weekly availability and Session dates links | T7 | WAITING EXTERNAL (OD-10) | TRN-001 |
| TRN-029 | Trainer notifications matrix | T7 | WAITING EXTERNAL (OD-9, OD-11, OD-1) | FND-014 |
| TRN-030 | Trainer ERPNext adapters | T7 | WAITING EXTERNAL (OD-1) | FND-001 |
| TRN-031 | Trainer permission matrix and negative tests | T7 | BACKLOG | TRN-002 and all feature tasks |
| TRN-032 | Trainer end-to-end journey suite | T7 | BACKLOG | all TRN tasks |

Recommended build order: TRN-027 and TRN-001 first (no external input), then TRN-002/030 (stub), T3 + T4 in parallel, T5 builder chain (014 → 015 → 016 → 017 → 018 → 019 → 020 → 021), T6 marking (023 → 024 → 025/026), T2 Today (needs 027 and 030), then 029, 022, 031, 032.

## Shared label keys used across TRN tasks (defined once, owner in brackets)

Plan status badges `TRAINER_PLAN_STATUS_ACTIVE` "Active", `TRAINER_PLAN_STATUS_ENDING_SOON` "Ending soon", `TRAINER_PLAN_STATUS_FINISHED` "Finished", `TRAINER_PLAN_STATUS_NONE` "No plan", `TRAINER_PLAN_STATUS_DRAFT` "Draft" are defined in TRN-004 and reused by TRN-006, TRN-007. Tracking type names `TRAINER_TRACKING_SETS_REPS` "Sets × reps", `TRAINER_TRACKING_SETS_REPS_WEIGHT` "Sets × reps + weight", `TRAINER_TRACKING_REPS_ONLY` "Reps only", `TRAINER_TRACKING_DURATION` "Duration" are defined in TRN-012. Marking status labels (Done / Not done / Pending, You / Patient) are defined in TRN-008. Shared `PATIENT_*` and `CONSULT_*` keys are owned by SHR tasks and referenced as "existing".

---

# Epic T1 — Setup and access

**Goal:** a Personal trainer can reach a role-correct, role-scoped portal using the same sign-in as the other two staff roles, and every later screen can rely on one scope service that answers "may this trainer see or change this patient at this clinic right now".
**Order:** TRN-001 → TRN-002 → TRN-003 (TRN-003 can run once FND auth tasks are done; it is mostly verification).

## FRD requirements that could not be fully turned into tasks / gaps

1. "Ending soon" warning period and inactivity day count have no value in any source: assumed 7 and 3 (OD-8).
2. Settings (default plan length, back-dated window, Undo window, personal plan on/off, Workout focus master) are Super-admin owned and not yet specified (OD-8); tasks use documented defaults.
3. Exercise name maximum length, "already added" duplicate handling in the picker, mid-week start dates, "Increase by" ranges, End-plan reason format and extending beyond 12 weeks are not in the FRD (marked ASSUMPTION in tasks; confirm).
4. Patient banner wording differs: m1.txt "Your trainer marked this at the gym" vs Trainer FRD "Your trainer ticked this at the gym" (one shared string needed).
5. Mobile weight input (whole and half numbers) is stricter than the Trainer portal (0–300, one decimal); portal stores one decimal.
6. Multi-clinic trainers: no clinic picker; rows show their clinic; FRD wording "signed-in clinic" no longer applies (OD-12).
7. Weekly availability, Session dates and home-demo booking specs (E1/E2/E3) do not exist (OD-10).
8. Who sends scheduled pushes (ending soon, finished state) is open (OD-9, OD-11).
9. Alert history location (patient workout page) is an inference; the FRD only says dismissed alerts "stay in the patient's history".
10. FRD gives no explicit audit requirements for trainer actions; audit recorded per DEVELOPMENT_PLAN 3.7.

<!-- EPIC_TABLE:START -->
## Epics and tasks in this module

| Epic | Tasks | Test cases | Status mix |
| ---- | ----- | ---------- | ---------- |
| [T1 Setup and access](t1-setup-and-access/README.md) | 3 | 32 | 2 TO DO · 1 WAITING EXTERNAL |
| [T2 Today and alerts](t2-today-and-alerts/README.md) | 2 | 29 | 1 BACKLOG · 1 WAITING EXTERNAL |
| [T3 My Patients and workout page](t3-my-patients-and-workout-page/README.md) | 6 | 74 | 6 BACKLOG |
| [T4 Exercise library](t4-exercise-library/README.md) | 2 | 23 | 2 BACKLOG |
| [T5 Plan builder](t5-plan-builder/README.md) | 9 | 115 | 6 BACKLOG · 3 WAITING EXTERNAL |
| [T6 Marking](t6-marking/README.md) | 5 | 72 | 2 BACKLOG · 1 TO DO · 2 WAITING EXTERNAL |
| [T7](t7/README.md) | 5 | 47 | 2 BACKLOG · 3 WAITING EXTERNAL |
<!-- EPIC_TABLE:END -->
