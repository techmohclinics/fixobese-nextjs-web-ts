# ERP guide v4 (2026-12-18, common-dev `f7c9945`): what changed for the web portal

File: `D:\fixobese\ERP API Docs\web-portal-api-guide-v4.md`. Compared with v3 by endpoint heading: 25 endpoints added, none removed.

## New endpoints
- **Workout plans:** `edit_workout_plan`, `end_workout_plan`, `extend_workout_plan`, `copy_workout_days`, `workout_plan_template`.
- **Exercise logs:** `exercise_day`, `exercise_log`, `mark_exercise`, `undo_marking`.
- **Activity (Admin Activity tab):** `activity.patient_summary`, `activity_day`, `week_grid`, `past_plans`.
- **Gym trainer portal (not ours to build now):** `trainer.trainer_today`, `trainer_patients`, `trainer_progress`, `trainer_alerts`, `dismiss_trainer_alert`; `trainer_availability.*` (5); `activity_masters.exercise_image_upload`.

## Changes to existing endpoints
- `portal.patient.patients`: new query `activity_plan` (all, active, ending_soon, finished, no_plan, no_trainer) and row field `activity_plan {status, days_left}`; null without `workout_plan.view`. Built in ADM-087.
- `Plan` (workout plan) now carries `can_edit_from`, `can_end`, `can_extend`, `edited_by_admin`, `end_note`. ADM-086 uses `can_end` and `can_extend`.
- `end_workout_plan` takes `note` for any reason (up to 200), errors `WORKOUT_PLAN_DRAFT`, `WORKOUT_PLAN_ENDED`, `WORKOUT_PLAN_NOT_RUNNING` (409). The response is the ended Plan.
- Session requests now carry `clinic_name` (ADM-088 Clinic column).
- Body parts: `used_by_active_count` (ADM-094 can show "Used by N active exercises").
- Clinics (`portal.me.get`, `portal.patient.clinics`): `city`.

## Still not in the guide (ERP "Gap")
- `portal.scheduling.practitioners`, `appointment_types` in `package_tiles` (booking wizard ADM-059 to 063, 069).
- A `mode` filter on `appointments` (ADM-072 Added tab); `details.reason` on `SLOT_TAKEN`.

## Follow-ups (1 to 4 done 2026-12-18)
1. ADM-088: show `clinic_name` instead of the id.
2. ADM-094: use `used_by_active_count`.
3. ADM-001 header: `city` for "Today at {city}" (the task title uses city).
4. ADM-084: Past plans from `activity.past_plans` (completion percent).
5. ADM-081 / 083: the Activity tab reads `patient_summary`, `activity_day`, `week_grid` (four reads, decision 0116).
