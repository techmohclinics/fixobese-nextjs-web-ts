# Answers to the web team's ERP questions (2026-12-17)

These answer `ERP-QUESTIONS.md` (2026-12-17) and the shorter list sent with it, checked against `common-dev` at
`3bba5b1`. That includes B21-B28 and B37, which merged after `web-portal-api-guide-v3.md`. Use the current guide
(`docs/api/web-portal-api-guide.md`) and the OpenAPI files in `openapi/portal/`.

**How to read the labels:**
- **Ready:** use it now.
- **Gap:** the ERP has to build it.
- **Dhruv:** a product decision that is still open.

## A. Blocks a feature

### 1. Booking wizard lists (ADM-059 to 063, 069)
- **Gap: practitioners.** The portal has no list of a clinic's practitioners for a service. The app has one
  (`app.scheduling.doctors`), but it covers endocrinologists only.
  - The portal's `day_view` doesn't help: its columns come from that day's visits, so a practitioner with no visit has no
    column.
  - We will add `portal.scheduling.practitioners(clinic, service)`, returning `{id, name, years, sees: [in_person,
    online], bookable_in_app, next_free{in_person, online}}`.
- **Gap: appointment types.** The app gets them inside `package_tiles` (`appointment_types: [{id, name, minutes,
  online_allowed}]`); the portal's `package_tiles` leaves them out. We will add them to the portal's `package_tiles`.
  - The Appointment Type master has no link to a service (FRD §10.3 unchanged), so there is no "one default type per
    service" yet (open question 15). **Dhruv:** either add a service on Appointment Type, or keep a list the clinic filters.
- **Counsellor list:** covered by the practitioners list, with `service=counselling`.
- **"Next free" per practitioner (B36):** covered by the practitioners list. Today the portal has only `free_days(...).next_day`, for
  one practitioner, type and mode.
- **Don't build the fallback** (reading practitioners from `day_view`): it misses anyone with no visit that day.

### 2. Patient requests (ADM-035 to 037; the Requests card of ADM-034)
- **Not in Phase 2.** `profile_settings.requests` stays `null` until Phase 3 (plan row B33, decision 0105). There is no
  endpoint or doctype yet for data-rights, grievance, erasure or deletion requests.
- Keep the card hidden.

### 3. Editing a published plan (B22) and activity data (B23, B25, B27): **Ready**
- **Plans** (`portal.workout_plans`):
  - `edit_workout_plan(plan, modified, plan_name, days[])`: changes today and later; past days must be sent as stored.
    It takes **no reason**.
  - `end_workout_plan(plan, modified, reason, note?)`: reason is "Patient stopped training", "Replaced by new plan",
    "Medical advice" or "Other".
  - `extend_workout_plan(plan, modified, weeks 1-4)`: up to 12 weeks in all.
  - `copy_workout_days(...)`: copies a day or a week and returns `{days}`; it stores nothing, so save or edit afterwards.
  - `workout_plan_template(patient, source)`: "Start from".
- **Marking** (`portal.exercise_logs`):
  - `exercise_day(patient, date)` and `exercise_log(log)`;
  - `mark_exercise(patient, date, slot, exercise, sets[]?, as_planned)`;
  - `undo_marking(log)`: the trainer's own marking, the same day only.
- **Progress** (`portal.activity`):
  - `patient_summary`: the trainer, the plan with `completion`, `status`, `days_left`, `last_7_days` and the `can_*`
    flags.
  - `activity_day(patient, date)`: the ring numbers and that day.
  - `week_grid(patient, date)` and `past_plans(patient)`.
  - 30-day figures are on `portal.patient.overview`, card `activity_adherence`.
- **"In one call":** no. Decision 0116 keeps four reads for the Activity tab: `patient_summary`, `activity_day`,
  `week_grid` and `past_plans`.

### 4. Session dates and trainer availability (B30)
- **Gap.** The session dates screen (case E2) and the free home demo (E3) are waiting for the client's answers. B30's
  MR (!196) adds only the trainers' weekly availability (E1).
- Once session dates exist, adding a date will mark the request booked by itself (`session_requests.mark_booked`), and
  `mark_session_request_booked` will go. Until then, keep "Mark session booked".

## B. Data the screens need

### 5. Clinic name on session requests
- **Gap:** `session_requests` sends only the clinic ID. We will add `clinic_name`.

### 6. Past plans: completion and "Ending soon" (ADM-084)
- **Completion:** `portal.activity.past_plans` carries `completion.percent`. `portal.workout_plans.workout_plans`
  doesn't, because its rows are for the plan builder; use `past_plans` for the Past plans list.
- **"Ending soon"** comes from the server; don't compute it in the portal:
  - `patient_summary.status` is Active, Ending soon, Finished or No plan, with `days_left`;
  - the patients list and the trainer's lists carry the same status.
- `ending_soon_days` is readable only with `settings.activity_view` (Business Admin, Clinic Admin), and you don't need it.
- **Gap (small):** `workout_plans`' summary rows have no running or ending-soon state. If the plan builder's list needs
  one, we'll add `status`.

### 7. Body parts: count of active exercises (ADM-094)
- **Gap:** `used_by_active` is a yes/no. We will add `used_by_active_count`.

### 8. Research consent (ADM-034)
- **Dhruv:** nothing records research consent yet (decision 0105, open point 2), and no task is planned.
- Keep "Not recorded yet".

### 9. Plan status on session requests (ADM-088): **Ready**
- `plan_status` is live since B25: Active, Ending soon, Finished or No plan.
- "No plan" now means the patient has no plan that has started.

### 10. Online links, Added tab (ADM-072)
- **Gap:** `appointments` has no `online` filter, and there's no "links added" list (decision 0107 defines only
  "Needed").
- We will add a `mode` filter (`in_person` or `online`) to `appointments`. Each row already carries `attend.link`.
- Until then, filter in the portal.

### 11. Referrals (END-027)
- **Psychologist** is refused ("Psychologist referrals aren't available yet.") and **nothing unlocks** in the app, per
  P18 and decision 0098. Both are intended. The task text is out of date, and the FRD's "unlocks those calendars" line
  should be dropped (0098, open point 9).
- `cards` has no search or filter and includes inactive patients, because the FRD lists none (0098, open points 4 and 6).
  **Dhruv:** add a name search and an active-only filter? Both are cheap.

### 12. Uploads and downloads from the portal (ADM-114, 115)
- The endpoints are `files.init_upload`, `files.complete` and `files.get_url`, under `fixobese.api.v1.files`, not
  under `portal.`. Uploads go as a presigned S3 PUT and the download link lasts 300 s.
- **Not verified:** the bucket's CORS isn't set up anywhere in code; it's infrastructure, and the staging bucket is an
  open point in `docs/status.md`. We'll set CORS for the portal's addresses (PUT and GET) on the staging bucket and give
  you a test patient. Tell us the portal's dev and staging addresses.

## C. Screens with no endpoint

| Screen | Answer |
|---|---|
| Clinic details (ADM-038) | Desk only (P21, Phase 1 Q9). Not planned for the portal |
| Reminder rules, Messages to patients, Resources & videos (ADM-039 to 041) | Phase 3 (fx_content; foundation design). No doctype yet |
| Medication settings (ADM-109) | Desk only (FX Medication Settings). A read endpoint is open (decision 0100, open point 2): **Dhruv** |
| Practitioner schedules and booking rules (ADM-073, 074) | Desk only (decisions 0032 and 0035). The capabilities `masters.practitioners` and `booking.rules` exist, but no endpoint uses them |
| Medicine slots (ADM-107, 108) | Confirmed: read only (`portal.medicine_slots.slots`). Editing stays in Desk (decision 0100 §4) |
| Lab values | `portal.assessment.save` (`labs`) is the only portal write today. Decision 0060 expected the Records tab to record them as well, but no task did. **Dhruv:** confirm the assessment form is final |

## D. Smaller points
- **`SLOT_TAKEN`:** it has no `details.reason`, and it covers taken, closed day, past, the app's limits, wrong mode
  and Marley's overlap check. Booked and blocked (leave) can't be told apart. **Gap:** we can add `details.reason`
  (`booked`, `blocked`, `closed`, `past`) if you'll use it.
- **Alert for a new session request (ADM-088 AC-4):** yes, `session_request.new` writes a bell row. If the patient has an
  able trainer, **only the trainer** gets it, linking to `/patients/<id>`; otherwise the clinic's admins get it, linking
  to `/gym-trainer-requests`. **Dhruv:** should the clinic admins get it too when there is a trainer?
- **B37: Ready.** The clinic can move just the nutritionist's half: call `portal.scheduling.move` on that half's
  appointment, any free time, any day (decision 0120). The doctor's visit stays. Moving the doctor's visit later brings
  the half back to right after it (0120, open point).
- **`series_label`:** confirmed null (decision 0102, item 10). Show `uses`.
- **Idempotency on masters saves:** yes, that is the pattern for every master; none of them takes an `Idempotency-Key`.
  - A retried add gets "A record with this name already exists." (422): read the list again and carry on.
  - A retried edit with the old `modified` gets 409 CONFLICT: reload.

## From the shorter list

| Question | Answer |
|---|---|
| Packages and visits left (B16-B18) | **Ready.** Packages: `portal.packages.*`. Visits left: `portal.patient_packages.patient_package` → `current.usage[]{service, included, used, left}`; also `portal.scheduling.package_tiles` and `uses` on each visit |
| Dietitian portal | **Ready** (not on your list for now): `portal.diet_plans`, `diet_tracking`, `nutrition`, `food_log` |
| Psychologist call-backs (open question 18) | None. Left out (decision 0049 §8, Q15). `callbacks_list` covers counselling enquiries only |
| Records rename, move, delete (C29) | **Ready:** `portal.records.rename`, `move`, `delete` (clinic documents), `remove` (a patient's upload, with a reason) |
| Records paging, `pages` null | `pages` on a document is its **PDF page count** ("2 pages"), not paging, and it isn't stored yet (decision 0072, open point 2). For "Page n of m" use `ceil(total / page_size)` |
| Comments and activity paging | `next` is an opaque cursor. Send it unchanged as `before` for the next (older) page; stop when it is `null`. `limit` is 1-50 |
| `keep_plan: false` on `assign_trainer` | **Ready.** It ends the running plan today, with reason "Gym trainer changed" (B21). A queued plan is kept |
| Gym Trainer has no `comment.view` | As built: the trainer doesn't see Comments & Activity (decision 0101, open point 8). **Dhruv:** grant it for their own patients? |
| Clinic city | **Gap (small):** FX Clinic has `city`, but the portal doesn't send it. We'll add `city` to `portal.me.get` clinics and `portal.patient.clinics` |
| `after_counselling` capability | The guide is right: `callback.work` to call it, and the list is limited to the clinics you reach with `appointment.book`. Both roles hold both by default. We'll make the guide's line say so |
| `portal.activity.trainer` upcoming | `upcoming` is a change not yet in force; show "From <effective_from>". `history` is newest first and includes the current trainer |
| Untyped responses | 33 real endpoints (plus 6 samples) have no typed `data`: 20 in `scheduling`, plus `patients`, `overview`, `me.get`, `prescriptions.*`, `security.*` and `session_requests.*`. **Gap:** no date yet; scheduling first |
| Clinic parameter on lists (FND-006) | `clinic` is optional on most lists; without it you get every clinic you reach, and a clinic you don't reach is 403 `OUT_OF_SCOPE`. `day_view` needs it unless you reach exactly one clinic. `patient.patients` has no `clinic` and always covers everything you reach |
| Audit of failed sign-ins, lock-outs, denied writes | The ERP writes the audit, not the portal. Failed sign-ins, lock-outs, failed OTPs and refused patient access are logged with the actor (user or attempted login), the client and the IP. A capability `FORBIDDEN` or a clinic `OUT_OF_SCOPE` isn't logged yet (**Gap**). There is no portal endpoint to read the audit |

## What the ERP will build from this

These are proposed, for Dhruv to approve and assign:
1. `portal.scheduling.practitioners`, and `appointment_types` in the portal's `package_tiles` (booking wizard).
2. `clinic_name` on session requests, and `city` on the portal's clinic lists.
3. A `mode` filter on `appointments` (the Added tab).
4. `used_by_active_count` on body parts.
5. `details.reason` on `SLOT_TAKEN`.
6. Response types for the 33 untyped endpoints, scheduling first.
7. Bucket CORS for the portal's addresses on staging, and a test patient.
8. Audit rows for capability and clinic-scope refusals.
