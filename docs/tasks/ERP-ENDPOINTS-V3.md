# ERP endpoints added in guide v3 (2026-12-16)

Digest of `web-portal-api-guide-v3.md` against v2: 41 endpoints added (157 now, 116 before), 18 changed, none removed. Full detail is in the guide; this lists what each new endpoint is for. Effect on the tasks: [ERP-API-V3-IMPACT.md](ERP-API-V3-IMPACT.md).

| Endpoint | HTTP | Capability | Rate limit | Idempotency-Key | Purpose |
| --- | --- | --- | --- | --- | --- |
| `portal.profile_settings.profile_settings` | GET | `patient.view` |  |  | The Profile & settings tab of a patient the caller reaches; a card the caller's role doesn't reach is null. |
| `portal.referrals.cards` | GET | `referral.create` |  |  | Referrals (Endo §8.1): one card per patient, by name. |
| `portal.referrals.save` | POST | `referral.create` |  |  | Save Referral (Endo:1195): replaces the patient's referrals; an empty list removes them. |
| `portal.nutrition.last_seven_days` | GET | `food_log.view` |  |  | Macro targets > Last 7 days vs target (Diet §7.5): daily calories against the calorie target. |
| `portal.nutrition.recent_log` | GET | `food_log.view` |  |  | Macro targets > Recent log (Diet §7.5): the patient's latest food entries. |
| `portal.diet_plans.version` | GET | `food_log.view` |  |  | One published version, current or replaced: what the Food log tab's plan link opens (C22). |
| `portal.diet_tracking.summary` | GET | `macro_target.edit` |  |  | My patients (Diet §3.2): the dietitian's patients with a dietitian consult, over the period. |
| `portal.diet_tracking.review` | GET | `macro_target.edit` |  |  | The selected patient's review panel, trend charts and daily log (Diet §3.3-3.5). |
| `portal.records.upload_options` | GET | `document.upload` |  |  | The upload dialog (§3): each category's active types, the formats and the size. Decision 0073, open point 6. |
| `portal.records.rename` | POST | `document.manage` | 60/m |  | Rename a document (§5; "Allowed for every document", §2.3). |
| `portal.records.move` | POST | `document.manage` | 60/m |  | Move a document to the other category (§5); the patient is told for a type they see. |
| `portal.records.delete` | POST | `document.manage` | 60/m | yes | Delete a clinic document (§5 "You can't undo this"). A patient's upload is removed with a reason instead. |
| `portal.records.remove` | POST | `document.manage` | 60/m | yes | 'Remove from the patient's records' with a reason (§5); the patient is told 'Your clinic removed <name>: <reason>'. `category` (required) is what the user chose under "What are you uploading?": "Prescriptions" or "Reports". A plain string,  |
| `portal.patient_packages.patient_package` | GET | `patient.view` |  |  | The package card of the patient's page. `current` is the package that counts today (running or ended, or the next to start); `status` says which. Usage rows with nothing included are not listed. |
| `portal.patient_packages.assign_package` | POST | `package.assign` |  |  | Assign a package from `start_date`. Refused (422, on `package` or `start_date`): not an active package of the patient's clinic; a start that would leave it already ended; a start on or before the current package's start. The package that is |
| `portal.patient_packages.package_end_date` | GET | `package.assign` |  |  | The Assign form's read-only end date (Endo §4.13): what `assign_package` stores, the start plus the package's months, less a day. A month without the start's day is cut to its last day before the day comes off: 31 January plus one month end |
| `portal.patient_packages.change_package_end_date` | POST | `package.change_end_date` |  |  | Change the end date of the current package. Send `expected_modified` (the card's `modified`, required): a package changed since is a `409 CONFLICT`. Not before the start, not into the next package's days; the patient is told. |
| `portal.patient_packages.set_nutritionist_trial` | POST | `package.nutritionist_trial` |  |  | Select or take back the nutritionist trial (the endocrinologist). Selecting needs a current package that has not ended, with a trial not used yet (422 on `selected`). |
| `portal.scheduling.package_tiles` | GET | `appointment.book` |  |  | Step 2 of '+ Book appointment' (Booking FRD §4.2): the package, and four tiles: Endocrinologist, Nutritionist, Gym trainer, Endocrinologist & Nutritionist, each with what is left (`subtitle`), `enabled`, and a `reason` when not ('No visits  |
| `portal.scheduling.links_needed` | GET | `appointment.book` |  |  | 'Online visit links' > Needed (Booking FRD §8): the online visits of the staff member's clinics that start today or in the next `days` days (1 to 30, today counts) and still have no meeting link, soonest first. Add one with `set_meeting_lin |
| `portal.medicine_slots.slots` | GET | `medicine_slots.view` |  |  | Medicine slots (Medicines §5.3), read-only: Slot, From, To, Meal, Order. Edited in Desk by the Super-admin. |
| `portal.session_requests.session_requests` | GET | `session_request.work` |  |  | Gym trainer session requests, newest first. `pending` (the default) is New and Contacted. `new` counts the New ones in the user's clinics, whatever the status filter. Each row: patient, clinic (today's), the trainer in force, plan status, r |
| `portal.session_requests.mark_session_request_contacted` | POST | `session_request.work` |  | yes | New becomes Contacted. On a Contacted request nothing changes. Session booked or Closed is 409 `SESSION_REQUEST_NOT_OPEN` with `details.status`. |
| `portal.session_requests.mark_session_request_booked` | POST | `session_request.work` |  | yes | Session booked. The Session dates screen (B30) will do this itself when a date is added; until then this is the button. |
| `portal.session_requests.close_session_request` | POST | `session_request.work` |  | yes | Close with a short note (required, up to 300 characters). |
| `portal.workout_plans.workout_plans` | GET | `workout_plan.view` |  |  | The patient's plans (Activity §2.4 'Past plans' and the current one). Drafts are listed only to a caller who may edit the plan (§5.5: 'Saves the plan without showing it to the patient'). |
| `portal.workout_plans.workout_plan` | GET | `workout_plan.view` |  |  | One plan, week by week, as the builder and the read-only 'View plan' show it; also the builder's Preview (§5.5). A draft only for a caller who may edit it. A missing plan is OUT_OF_SCOPE, as one out of reach. |
| `portal.workout_plans.workout_plan_defaults` | GET | `workout_plan.edit` |  |  | What a new plan starts with (§5.1). |
| `portal.workout_plans.save_workout_plan` | POST | `workout_plan.edit` | 30/m |  | §5.5 Save draft: the whole plan. Without `plan`, a new draft; with it, that draft's content is replaced (`modified` as the read returned it; 409 CONFLICT if it changed). A day not sent is an empty workout day. A published plan is 409 WORKOU |
| `portal.workout_plans.publish_workout_plan` | POST | `workout_plan.edit` |  | yes | §5.5 Publish: every workout day has a focus and an exercise, every exercise its mandatory targets, the start date isn't past, a trainer is assigned, and no other published plan of the patient meets its dates. The patient gets 'Your new work |
| `portal.personal_plan.personal_plan` | GET | `workout_plan.view` |  |  | §2.5 Personal plan: exercise, days, targets, duration, the patient's note, added on and last changed on, and those removed by the patient. Empty: 'The patient has not added any exercises of their own.' |
| `portal.activity_masters.exercises` | GET | `exercise_library.view` |  |  | The library, by name (Trainer §7 "Search by name; filter by body part, type and tracking"). `active_only` for the plan builder's picker (Trainer §5.3 "Only active exercises can be added"); inactive ones too otherwise. |
| `portal.activity_masters.exercise_options` | GET | `exercise_library.view` |  |  |  |
| `portal.activity_masters.save_exercise` | POST | `masters.exercises` |  |  | Adds an exercise when `id` is empty, otherwise saves the one the screen read; a new name renames it. Left out: `active` is on for a new exercise and kept on an edit; `shown_to_patients` is kept on an edit, and for a new exercise on for Card |
| `portal.activity_masters.add_exercise` | POST | `exercise.add` |  |  | The plan builder's "+ New exercise" (Trainer §5.3): saved active, added by the caller, not shown to patients. |
| `portal.activity_masters.body_parts` | GET | `exercise_library.view` |  |  | Every body part, inactive ones too, by name. |
| `portal.activity_masters.save_body_part` | POST | `masters.exercises` |  |  | `active` left out: on for a new body part, kept on an edit. |
| `portal.activity_masters.workout_focuses` | GET | `exercise_library.view` |  |  | Every focus, inactive ones too, by Order then name (§5.3 "Display order in the plan builder dropdown"). |
| `portal.activity_masters.save_workout_focus` | POST | `masters.exercises` |  |  | Left out: `order` is 0 and `active` on for a new focus; both kept on an edit. |
| `portal.activity_masters.activity_settings` | GET | `settings.activity_view` |  |  |  |
| `portal.activity_masters.save_activity_settings` | POST | `settings.activity` |  |  | Saves the screen as a whole; `modified` is what `activity_settings` returned (null before the first save). |
