# Effect of ERP guide v3 (2026-12-16) on the tasks

Source: `D:\fixobese\ERP API Docs\web-portal-api-guide-v3.md` (checked by the ERP team against common-dev `498aa28`). New endpoints are listed in [ERP-ENDPOINTS-V3.md](ERP-ENDPOINTS-V3.md). 41 endpoints added, 18 changed, none removed; capability codes went from 65 to 73 (new: `exercise.add`, `exercise_library.view`, `medicine_slots.view`, `notification_choice.view`, `package.nutritionist_trial`, `session_request.work`, `settings.activity_view`, `trainer_session.request`).

## 1. Changes to endpoints we already use

| Endpoint | Change | What to do |
| --- | --- | --- |
| `portal.activity.assign_trainer` | `keep_plan: false` now really ends the running workout plan today (reason "Gym trainer changed"; a plan queued for later is kept). | ADM-082: enable "End the current plan today" and send `keep_plan` accordingly. Today the radio is disabled and `keep_plan` is always true. |
| `portal.scheduling.appointments` / `appointment` | `trial` (true/false/null) and `uses` ("1 of 3 endocrinologist visits", "The nutritionist trial", "Not counted against the package") are now filled; `series_label` stays null (open question, decision 0102): show `uses`. | ADM-054/055 and the details dialog can show `uses`. |
| `portal.scheduling.book` | New refusals `NO_VISITS_LEFT` (409, `details.service` and `details.reason`) and `PAIR_REQUIRED` (409); the answer carries `trial`. | Map both in `failScheduling` and `refusalText` when booking is built (ADM-063). |
| `portal.scheduling.move` | A move keeps the visit's package, service and trial and is never refused for visits left. | Nothing to build. |
| `portal.scheduling.set_meeting_link` | The practitioner now also gets an email (B40). | Nothing to build. |
| `portal.scheduling.free_slots` | `online` now comes from the schedule's own "Online visits" flag (B39). | Nothing to build. |
| `portal.records.documents`, `view`, `download` | New `history` filter (default true, includes the patient's deletes whose archived copy was kept), new `document_date` and `removed` fields. | ADM-111 to 113 read them; ADM-121 (patient-deleted uploads) can show "Deleted by patient". |
| `portal.records_masters.*` | `in_use` counts a kept archived copy, not removed documents. | Wording only. |
| `portal.food_log.day` | Returns `StaffDay` with a `diet_plan` link (`PlanLink` or null). | ADM-129 can link to the plan version. |
| `portal.diet_plans.versions` | An older version's meals are now readable with `portal.diet_plans.version` (C22). | Dietitian and ADM Food log. |
| `portal.packages.*` | Assigning exists; an inactive package is refused on assign. | Wording only. |

## 2. New endpoints and the tasks they unblock

| ERP piece | Endpoints | Tasks moved to TO DO |
| --- | --- | --- |
| B16 to B18 packages and visits left | `portal.patient_packages.patient_package`, `assign_package`, `package_end_date`, `change_package_end_date`, `set_nutritionist_trial`; `portal.scheduling.package_tiles` | ADM-031, ADM-058, ADM-078, ADM-079, END-012 |
| C29 Records edits | `portal.records.rename`, `move`, `delete`, `remove`, `upload_options` | ADM-116 to ADM-119 (ADM-114/115 upload also gets its options list) |
| B19 and B21 Activity masters and workout plans | `portal.activity_masters.*` (exercises, body parts, workout focuses, activity settings), `portal.workout_plans.*` (plans, plan, defaults, save draft, publish), `portal.personal_plan.personal_plan` | ADM-084, ADM-092 to ADM-096 |
| B29 Session requests | `portal.session_requests.*` (list, contacted, booked, close) | ADM-088, ADM-089 |
| B33 Profile & settings | `portal.profile_settings.profile_settings` (health, notification choices, research consent, package, personal, wellbeing; `requests` is always null) | ADM-034 (the requests part stays open) |
| B39 Online links | `portal.scheduling.links_needed` | ADM-072 can add the 'Needed' tab |
| C24 Referrals | `portal.referrals.cards`, `save` | END-027 |
| C32 Medicine slots | `portal.medicine_slots.slots` (read only) | ADM-106 (view); edits stay in Desk |
| Diet tracking and nutrition | `portal.diet_tracking.summary`, `review`; `portal.nutrition.last_seven_days`, `recent_log`; `portal.diet_plans.version` | DIE-009 and the Dietitian chain (not picked for now, by decision) |

## 3. Still missing after v3 (from the guide's own list, and from our tasks)

- **B22**: edit a published plan, end it with a reason, extend it, copy a day or week. `save_workout_plan` on a published plan is 409 `WORKOUT_PLAN_PUBLISHED`. Blocks ADM-085 (edit) and ADM-086.
- **B23**: marking exercises done and the exercise logs. **B25**: activity progress and summary (7- and 30-day figures, ring, week grid, patients-list activity column). **B27**: the Activity tab as one call (`patient_summary`, day view, log panel). Block ADM-081 (last 7 days, last activity), ADM-083, ADM-087, ADM-091 and the trainer's Today tab.
- **B28** Gym Trainer portal screens' own calls, **B30** trainer availability and sessions.
- **Patient requests** (data rights, grievance, erasure, deletion): `profile_settings.requests` is always null. Blocks ADM-035 to ADM-037.
- **Booking wizard lists**: still no endpoint listing the practitioners of a clinic for a service, or the appointment types (default minutes, online allowed), or the counsellor's. `free_days` and `free_slots` need `practitioner` and `appointment_type`. Blocks ADM-059, 060, 061, 069. `masters.practitioners` and `booking.rules` have no endpoints: ADM-073, 074.
- No endpoint for Clinic details, Reminder rules, Messages to patients, Resources & videos (ADM-038 to 041), nor Medication settings (ADM-109).
- B37 (move only the nutritionist half), B41 (WhatsApp notices, server side).
- `series_label` ("Monthly visit 2 of 3") is null by decision 0102: show `uses`.
- Lab values still have no endpoint of their own: they go through `portal.assessment.save` (`labs`).

## 4. Open questions the guide still lists for the ERP team

`details.reason` on `SLOT_TAKEN`; links on more notifications (the feed table is in the guide); typing the ~40 untyped responses.

## 5. Not decided here

- Whether to start the Dietitian portal now that its endpoints exist (see ERP-ENDPOINTS-V3.md).
- Whether the Admin tasks above are built in the order of the table.
