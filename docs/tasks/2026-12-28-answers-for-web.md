# Answers to the web team's questions (2026-12-28)

Answers to `ERP-QUESTIONS-OPEN-2026-12-28.md`, checked against `common-dev` at `4029b69`. Each answer starts with a
status:
- **Ready:** use it now.
- **Gap:** the ERP has to build it.
- **Dhruv:** a product decision that is still open.

The API guide is `docs/api/web-portal-api-guide.md`.

## Part 1. The 23 December list

**Questions 2 to 34 were answered on 22 December**, with the same numbers, in `docs/api/2026-12-22-answers-for-web.md`
(sent with the 22 Dec merge). Please read that file first: most items there are Ready. What has changed since:

| # | Now |
|---|---|
| 7 | **Ready (Phase 3, S2).** Issuing a prescription now sends `prescription.issued` to the patient (bell and push: "New prescription from {clinic}.") and `prescription.issued_staff` to the patient's care team (bell: "{doctor} issued {rx_number} for {patient}: {medicines}."). A stopped medicine also sends `medicine.stopped_staff` to the care team. The staff bell is read with `portal.notifications.list` and `mark_read` |
| 9, 11 | **Ready**, as answered on 22 Dec: `city` is on `portal.me.get` clinics, and `used_by_active_count` is on `portal.activity_masters.body_parts` |
| 15 | **Waiting for you:** send us the portal's dev and staging addresses for the bucket's CORS |
| 16 | **Waiting for the client's screens.** Weekly availability (B30) is Ready; session dates (E2) and the home demo (E3) are not built |
| 47 | **Dhruv:** the sign-in email placeholder domain is still open |

**49. Meal slots for a patient with no plan.** **Gap.** Meal slots don't belong to a plan: they are one list for the
whole site (Breakfast, Lunch and so on, set by the Super-admin in Desk), the same for every patient. But the portal
gets them only inside a plan's `days[].meals`. For a patient with no plan, `portal.diet_plans.plan` returns
`draft: null, published: null`, so there are no slots to draw. We'll add the slot list (keys, names, default times,
calorie shares, in order), either as its own call or on `plan`. Tell us which you'd rather have.

**50. A session today, and rest days, on the trainer's Today.**
- **Sessions: Gap.** They wait for session dates (E2), which wait for the client's screens (16).
- **Rest days: Ready.**
  - `portal.exercise_logs.exercise_day` returns `rest_day` (the plan day's rest flag), `trainer_exercises` and `personal_exercises`. A day with no trainer exercises shows "Nothing planned for this day".
  - The progress grid (`trainer_progress`) marks `rest: true` on a rest day, or on a day with no exercises while a plan runs.
  - `trainer_today` leaves out patients who are on a rest day.

**51. `ending_soon` alert fields, and dismissal history.** **Partly Ready; two small Gaps.**
- **Fields:** every trainer alert has `kind`, `patient`, `patient_name`, `key`, `message` and `since`.
- **`ending_soon`:**
  - there is no days-left or end-date field: the days are in the `message` sentence ("{name}'s plan ends in N days.");
  - `since` is null (it is set only for `assigned`, `session_request` and `plan_edited_by_admin`);
  - the end date is the part of `key` after the colon. Don't parse it: we can add `days_left` and `end_date` if you need them.
- **Dismissing:** `portal.trainer.dismiss_trainer_alert(patient, kind, key)`. A dismissed alert comes back only when its situation changes: the `key` changes when a plan is extended, and an inactivity streak is keyed by its first day.
- **Dismissal history: Gap.** Each dismissal is stored and audited, but no endpoint returns dismissed alerts (`trainer_alerts` leaves them out). Tell us if you need to show it.

**52. Undo of a marking that replaced the patient's.** **Ready, as the rules are.** A trainer's marking replaces the
patient's. `undo_marking` doesn't bring the patient's marking back: the exercise is unmarked again. Its `status` is
`Pending`, or `Not done` for a past date, and `marking` is null. The history keeps both markings and the undo
(`portal.exercise_logs.exercise_log`, action `undone`). Undo is for one's own marking, on the day it was made:
- someone else's marking: `NOT_YOUR_MARKING`, 409, "Only the person who marked it can undo it.";
- after that day: `UNDO_CLOSED`, 409;
- already unmarked: `NOT_MARKED`, 409.

**53. Idempotency-Key on `mark_exercise` and `undo_marking`, and "Marked by trainer".**
- **The key: Gap.** Neither takes an Idempotency-Key today.
  - A repeated `mark_exercise` saves the same values again, but stamps a new time and adds a change to the history.
  - A second `undo_marking` answers `NOT_MARKED` (409), which you can treat as done.
  - We can add the key if you want it.
- **"Marked by trainer": Ready.** Each exercise has `marking.marked_by` (`Patient` or `Trainer`), `marking.marked_by_name` and `marking.ticked_at_gym`.
- **Telling the patient: none is sent.** No push or bell goes to the patient when a trainer marks; it isn't in the catalogue (63).

**54. `window_days` in `exercise_day`.** **Ready / small Gap.**
- **What exists:** there is no `window_days`. The window is the Activity setting `backdated_days` (0 to 7, 2 by default): today and that many days back. `exercise_day` has `can_mark` on the day and on each exercise. A date outside the window is refused with 422 `VALIDATION_ERROR` and `fields.date`: "This date can no longer be marked." or "Future dates cannot be marked."
- **If you want the number itself:** we can add `window_days` to `exercise_day`.

## Part 2. New since 23 December

### J. Test environment

**55. A test ERP for the web team.** **Partly Ready, the rest Dhruv** (it needs a server).

What exists:

| Need | Status |
|---|---|
| A site with synthetic users per role and synthetic patients in and out of scope | **Ready on a development server.** The demo seed (`bench --site <site> fx-seed --demo`) makes clinics, a Business Admin, Clinic Admin, Endocrinologists, Dietitians, Gym trainers and a Counsellor, and patients at several clinics, with care teams, packages, upcoming visits, a workout plan and requests. Running it again adds nothing twice. **It has no diet data** (no macro targets, diet plan, food log or past visit), so Dietitian checks will find none yet; its Counsellor is the Business Admin user |
| A known sign-in code | **Ready on a development server:** `dev.sign_in_code` returns a number's latest sign-in code (decision 0036). It works only with console mode, developer mode and `fx_dev_codes_api` on, so never on a server with real patients. Nothing is sent by WhatsApp there |
| A settable "today" | **Gap.** The ERP reads the real clock; our own tests freeze it in-process, which a running server can't. A clock switch for a test site is possible, but risky: Dhruv to decide |
| A reset between runs | **Gap.** There is no reset command. A test site can be restored from a backup taken right after the seed |
| A hosted test site you can reach | **Dhruv:** a server for it, and who runs it |

### K. Exercise library

**56. The trainer can't edit or deactivate their own exercise.** **Dhruv.**
- **Today:** a Gym trainer has `exercise.add` and `exercise_library.view`, but not `masters.exercises`. So `save_exercise` (which also deactivates, with `active: false`) is for Admin / Support and the Super-admin only. "Should the author edit their own?" is open point 2 of decision 0104.
- **What the FRD says:** Trainer §7 says trainers can't edit or deactivate exercises added by others, which suggests they can edit their own.
- **If Dhruv says yes:** the ERP adds an author check to `save_exercise` for trainers, and an `is_mine` flag on each exercise (`added_by` is a label, not an id: see 60).

**57. Name length.** **Ready: 60.** The Admin Activity FRD §5.1 says at most 60 characters, and the ERP checks 60
(`library.MAX_EXERCISE`). Equipment is also 60, and the description 500; those two are on `save_exercise` only, as `add_exercise` doesn't take them.

**58. Idempotency-Key on `add_exercise`.** **Gap (small).**
- **Today:** `add_exercise` doesn't take the key. A retry with the same name is refused as a duplicate; a name typed differently isn't caught.
- **What we can do:** add the key, with the 24-hour window other writes use.

**59. Image rules.** **Ready.**
- **Types and size:** JPG, JPEG, PNG, GIF or WebP, at most 10 MB each, 1 to 10 images.
- **Upload step:** `exercise_image_upload(file_name, size)` (200 an hour per user) gives an upload link, valid for 5 minutes, and a ticket. The ticket must be used in `add_exercise` within 1 hour, by the same user.
- **Refusals at step 1:** 422 `VALIDATION_ERROR` with `fields.size` ("The file can be at most 10 MB." or "This file is empty.") or the type ("Use a JPG, PNG, GIF or WebP image.").
- **Refusals on `add_exercise`:** 422 `VALIDATION_ERROR` with `fields.image_tickets` and one of:
  - "Exercise image is mandatory."
  - "Add at most 10 images."
  - "Upload failed. Please try again." (an expired or unknown ticket).

**60. Library search at scale.** **Ready, with one limit.**
- **Filters:** `portal.activity_masters.exercises` filters on the server by `search` (name contains), `body_part`, `type`, `tracking` and `active_only`, ordered by name.
- **Author:** each exercise has `added_by`, a label: 'Admin', 'Super-admin', or the trainer's name. It isn't an id, so don't use it to tell "mine" from others' (see 56).
- **The limit:** it has no paging and returns every match. At 2,500 or more exercises, send a search or a filter. We can add paging if you need it.

### L. Weekly availability

**61. `save_my_availability`.** **Ready.**
- **(a)** 10 periods a day is the ERP's limit (`MAX_PERIODS`). The FRD gives no figure.
- **(b)** Yes: periods may touch (09:00 to 12:00 and 12:00 to 15:00) but not overlap, at any clinic.
- **(c)** A clinic can't be taken off a trainer's links while they have periods there from today on: the ERP refuses the unlink until those periods are removed. Past days can't be edited (`editable: false` on the day); a past period at a clinic that was later removed still shows with its clinic id, though that clinic is no longer in `clinics`.
- **(d)** Yes, a different endpoint: `portal.trainer_availability.trainer_availability(staff, week_of)` and `save_trainer_availability(staff, week_of, days, version)`, with `trainer_availability.edit` (Admin / Support and the Super-admin). It replaces only the periods at the caller's clinics; periods elsewhere show as `busy`. The trainer picker is `availability_trainers`.

**62. Session dates (E2).** **Waiting for the client's screens** (see 16). Keep "This screen isn't available yet." The
alert's "Add session date" should open the session request until then.

### M. Notifications

**63. The notification catalogue.** **Ready: the ERP sends everything; the portal sends nothing.**
- **Where staff read them:** `portal.notifications.list` (and `mark_read`). An item has `id`, `title`, `description`, `link` (where to go), `read` and `created`. **It has no event name**, so the event codes below are for reference: you can't switch on them.
- **Patients:** they get them in the app (bell and/or push), and the push only if their settings allow it.
- **Repeats:** a reminder sends once per occasion; for example, inactivity once per streak.

The events that reach staff in the portal (bell; the online-link one also by email):

| Event | Who | Text |
|---|---|---|
| `visit.booked_staff`, `visit.moved_staff`, `visit.cancelled_staff` | The practitioner; for a move or cancel made in the app, the clinic's front desk as well | "{patient} is booked with you for {when} at {clinic}." and the like |
| `visit.link_staff` | The practitioner (bell and email) | "The {provider} link for {patient}'s online visit on {when} was {what}." |
| `prescription.issued_staff`, `medicine.stopped_staff` | The rest of the care team (not the prescriber) | "{doctor} issued {rx_number} for {patient}: {medicines}." and "{doctor} stopped {stopped} for {patient}." |
| `referral.made_staff` | The care-team members of the role referred to (nobody if there are none) | "{referrer} referred {patient} to you ({consultant})." |
| `diet.plan_not_published_staff` | Every active dietitian on the care team | "{patient} still has no published diet plan 3 days after their consult." |
| `diet.review_due_staff` | Every active dietitian on the care team | "Time to review {patient}'s diet tracking." |
| `diet.stopped_logging_staff` | Every active dietitian on the care team | "{patient} has logged no food for 3 days." |
| `trainer.assigned` | The trainer | "{patient} is assigned to you from {when}." |
| `session_request.new` | The assigned trainer if they can work; otherwise the clinic's Admin / Support and every Super-admin | "{name} asked for a gym trainer session." |
| `workout.inactive_staff` | The trainer, the clinic's Admin / Support, every Super-admin | "{patient} has marked no exercise for {days} planned days." |
| `workout_plan.edited_by_admin` | The trainer | "Edited by {editor} (Admin): {patient}'s plan {plan_name}." |
| `wellbeing_flag.raised_staff`, `wellbeing_flag.escalated_staff` | The active Endocrinologists on the care team | "{patient} logged {reasons}." and "{escalated_by} escalated {patient}'s wellbeing flag ({reasons})." |
| `lab_values.entered` | The Endocrinologists on the care team, except the one who saved | "New lab or body-composition values for {patient}." |
| `height.changed` | The active care team | "{patient} changed their height in the app. Check it at the next visit." |
| `document.uploaded` | The clinic's Admin / Support, every Super-admin, and the care team members who may see documents (not gym trainers) | "{patient} uploaded {name} ({category})." |
| `assessment.submitted`, `patient.signed_up`, `onboarding.stalled`, `callback.new` | The clinic's Admin / Support and every Super-admin | |
| `package.ending_soon_staff` | The clinic's Admin / Support and every Super-admin | "{patient}'s {package} package ends on {end_date} ({days} left)." |
| `deficiency.nudged` | Whoever acts on the deficiency | "{patient}: {deficiency}. Please take a look." |

Patients get, in the app:
- **Visits:** `visit.booked`, `visit.moved`, `visit.cancelled`, `visit.link_ready` and `visit.reminder`.
- **Prescriptions and medicines:** `prescription.issued`, `medicine.dose_due`, `medicine.dose_changed` and `medicine.stopped`.
- **Diet:** `diet_plan.published`, `macro_target.saved` and `meal.log_due`.
- **Workouts:** `workout_plan.published`, `workout_plan.updated`, `workout_plan.ending_soon` and `workout.day_due`.
- **Packages:** `package.assigned`, `package.end_date_changed` and `package.ending_soon`.
- **Documents:** `document.added`, `document.moved`, `document.removed` (with a reason) and `document.deleted`.
- **Other:** `request.completed` and `request.rejected`, the clinic's messages and offers, and `assessment.score_complete`.

**64. Inactivity alerts.** **Ready (Phase 3, V7).**
- **The rule:** a patient whose last N planned days (days with trainer exercises; rest days skipped; today left out) have nothing marked. N is the Activity setting `inactivity_days`: 2 to 14, 5 by default.
- **When it's checked:** at 08:00 each day.
- **Who is told:** the trainer (if they can work), the clinic's Admin / Support and every Super-admin, by bell, once per streak.
- **On the trainer's panel:** the same flag shows as an alert (`trainer_alerts`, kind `inactive`).

**65. Push failure on the trainer's screen.** **Dhruv (we suggest dropping it).** The ERP sends a push after the write
has been saved, from a queue, with retries. The write's answer comes before the push is tried, so it can't say whether
the push went. A later "push failed" notice to the trainer is possible, but it would be a new event.

### N. Lists and performance

**66. Page size 2,500.**
- **Patients:** `portal.patient.patients` filters (`chip`, `activity_plan`), searches and sorts (`sort`: updated, name, next_visit) on the server. It takes `page_size` 20, 100, 500 or 2,500, and is tested with 10,000 patients: a 2,500-row page must come back in under half a second on the server (tested for Clinic Admin, Business Admin, Dietitian and Endocrinologist). We haven't measured its size over the wire; tell us if you need that figure.
- **Other lists:** `portal.trainer.trainer_patients` and `records.documents` take the same page sizes. `appointments` and `consultations` take up to 100 a page (25 by default); `consultations` takes only `page` and `page_size`, with no filter, search or sort. `portal.diet_plans.plans` takes up to 50.
- **Masters** (exercises, body parts, diet templates and the like) return the whole list, small by nature. Searching and sorting those in the browser is fine.

**67. Total counts.** **Ready on the paged lists:** `patients` (`total`, and `pending`), `appointments`,
`diet_plans.plans`, `records.documents` and `trainer_patients` carry `total`. `consultations` has `today.count` and
`upcoming.count` instead. `activity_masters.exercises` carries `count`.

### O. Sign-in, session and scope

**68. Deactivation and lock.**
- **Deactivation: at once.** Deactivating a staff member ends every session immediately. Their next API call answers 401 `UNAUTHENTICATED` ("Please sign in."), and a refresh answers 401 `REFRESH_INVALID`.
- **Password lock: per typed email, whatever the address.** Five wrong passwords in a row lock that email for 15 minutes: `ACCOUNT_LOCKED`, HTTP 429, with `details.retry_in` in seconds. A correct password or a **password reset clears it**. The sign-in code lock is separate (answers of 23 Dec, 3 and 9).

**69. Idle timeout.** **Ready: enforced by the ERP.** A staff session ends after 30 minutes without activity, with a
12-hour cap overall. It is checked on every call and on refresh, so a stolen token can't be kept alive past it.
- An API call on an idle session answers 401 `UNAUTHENTICATED` ("Please sign in.").
- The refresh that follows answers 401 `SESSION_IDLE`, "For security, you were signed out after 30 minutes of inactivity." Show that message on the sign-in page.

**70. Scope ended mid-session.** **Ready: `OUT_OF_SCOPE` (403), on reads and writes**, with the message "This patient
isn't in your care." Scope is checked on every call with no cache, so it holds from the first call after the assignment
or care-team link ends. `FORBIDDEN` (403) is for a missing capability. Your own wording is fine to show.

**71. Audit of refused calls.** **Ready: the ERP records them.**
- **A patient outside scope:** recorded on every refusal (`patient.access_refused`).
- **A missing capability or a clinic outside scope:** recorded at most once per user, action, target and endpoint every 10 minutes (`access.forbidden`, `clinic.access_refused`).
- **Each entry has:** user, roles, action, target, endpoint, client, IP address and time.
- **So:** the portal doesn't need to keep its own record of the refusal, and keeping one would be a second copy.

### P. Dietitian

**72. Profile card: clinic open or closed, and city.**
- **City: Ready.** Each clinic on `portal.me.get` has `city` (with `id`, `name`, `code` and `is_live`).
- **Open or closed: Gap.** The ERP keeps each clinic's open days and hours (`opens`, `closes`), but `me.get` doesn't return them. We can add the hours, or an `open_now` flag. Tell us which you'd rather have.

**73. Diet templates.** **Ready.**
- **Names:** the name check ignores case. Spaces are tidied before the check: leading and trailing spaces go, and double spaces inside become one.
- **Deleting:** `delete_diet_template` never refuses as "in use". Send the `modified` value from the list: without it, it answers 422 ("Send the record's modified value from the list."). A macro target keeps the template's name as text, not a link. It refuses only a stale `modified` (409) or an unknown template (404).
- **Apply template:** the list is `portal.masters.diet_templates`, read fresh on each call, so a template saved or deleted shows at once.

## Part Q (what the portal doesn't do)

Agreed:
- the ERP sends every notification (63);
- the ERP is the final word on scope on every call (70);
- the ERP makes the prescription PDF and its number (22 Dec, 6);
- the portal shows what the ERP returns and leaves the rest out.

The gaps above (49, 51, 53, 54, 58, 60, 72) are small. Tell us which you need first.
