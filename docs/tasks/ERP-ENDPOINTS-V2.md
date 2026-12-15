# ERP portal endpoints added in guide v2 (2026-12-15)

Source: `D:ixobese\ERP API Docs\web-portal-api-guide-v2.md` (common-dev `0200ca1`). A condensed digest like [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md), for the 41 endpoints that guide v1 did not have. What changed in code and tasks is in [ERP-API-V2-IMPACT.md](ERP-API-V2-IMPACT.md). Read the guide itself for full field tables.

Base: `/api/method/fixobese.api.v1.` + suffix. Bearer token. Success `{"data": ...}`. Shared errors as in ERP-ENDPOINTS.md.

## Patients

### patient.details
- GET `portal.patient.details`; capability `patient.view`
- Purpose: Profile > Personal details (admin home FRD §2.1) of a patient the user's role reaches, with "Last changed by".
- Inputs: `patient` string (required)
- Returns: `PersonalDetailsView`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `patient.view` scope. An unknown patient ID gets the same answer.
- Note: `modified` is the token for the next `update_details`. Send it back as `expected_modified` exactly as received. It is the Patient record's own timestamp as a string (site time, for example `2026-12-15 10:20:30.123456`), not a UTC ISO time: don't parse or reformat it.
- Note: `date_of_birth` is a date, `YYYY-MM-DD`. `gender` is the stored value (Male or Female from the portal and the app). `full_name` is the record's full name, built from the three name parts.
- Note: `mobile` is the number the patient signs in with. It is shown here but can't be changed with `update_details`; use `change_mobile`.
- Note: `last_changed` is "Last changed by ..." (admin home FRD §2.1). It covers the six editable fields (names, date of birth, gender, email) and the mobile number (since B42), whoever changed them: this portal, the app, Desk, or the assessment's Gender answer. - `by_patient: true`: show "Last changed by the patient in the app on <date>". `by` is then `null`. - `b…
- Note: `photo` is a short-lived link to the patient's profile photo, or `null` when there is none. `url_expires_in` is 300 seconds: read `details` again for a new link. Reading it writes no audit entry.
- Note: The portal can only show the photo. Uploading and removing it are app endpoints only (`app.profile.photo_upload`, `set_photo`, `remove_photo`, used by the patient on their own record). No `portal.*` endpoint changes it.
- Note: Anyone with `patient.view` for the patient can read this, the gym trainer included. Reading writes no audit entry.

### patient.update_details
- POST `portal.patient.update_details`; capability `patient.edit_demographics`
- Purpose: 'Edit personal details': send only what changed. Not the mobile number (`change_mobile`). A patient who changed in the meantime (the patient in the app, or another staff member) is a CONFLICT: reload and try again.
- Returns: `PersonalDetailsView`
- Error: `VALIDATION_ERROR` 422: Missing or invalid: `{names}` — A field fails its input rule (see below), or the body has a field that isn't listed, such as `mobile` (`fields.mobile`: "Extra inputs are n…
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `patient.edit_demographics` scope. An unknown patient ID gets the same answer.
- Error: `CONFLICT` 409: This patient was changed after you opened it. Reload and try again. — `expected_modified` was sent and the record's `modified` is different now (the patient in the app, another staff member, Desk or any other…
- Error: `VALIDATION_ERROR` 422: Date of birth can't be in the future. — A changed `date_of_birth` is after today (clinic day). `fields.date_of_birth`.
- Error: `VALIDATION_ERROR` 422: Patients must be 18 or older. — A changed `date_of_birth` makes the patient younger than 18. `fields.date_of_birth`.
- Error: `VALIDATION_ERROR` 422: Check the year of birth. — A changed `date_of_birth` makes the patient older than 120. `fields.date_of_birth`.
- Error: `VALIDATION_ERROR` 422: The full name is too long. Use an initial for the middle name. — The first, middle and last names, joined with spaces, would be longer than 120 characters. The stored names count too, not only the ones se…
- Note: Send only the fields that changed, with `patient` and `expected_modified`. A field not sent is left alone. A field sent with its stored value is ignored.
- Note: Clearing: `middle_name` and `email` sent as `null` or `""` are cleared. The other four can't be cleared.
- Note: The mobile number can't be changed here: sending `mobile` is a 422, not ignored. Use `change_mobile` (next entry).
- Note: The age rules (future date, 18, 120) are checked only when the date of birth sent differs from the stored one. So an old record with an odd date can still have its email fixed.
- Note: `expected_modified`: send the `modified` from `details` (or from the last `update_details` answer). If it is left out or `null`, there is no check and the last save wins. The check runs even when nothing would change, so a stale token is a 409 even for a no-op save. On 409, reload `details` and let the user redo the edit.
- Note: Two saves at once: the record is locked for the save, so they run one after the other. With the same `expected_modified`, the second gets 409.
- Note: Nothing changed (nothing sent, or every value equal to the stored one): nothing is written, no audit entry, and `last_changed` and `modified` stay the same. The answer is still 200 with the details.

### patient.change_mobile
- POST `portal.patient.change_mobile`; capability `patient.edit_demographics`; rate limit 30/h
- Purpose: Edit personal details, Mobile (admin home FRD §2.1). No code: the clinic has the number from the patient. The patient's app sign-ins all end, and the new number is the next sign-in (the patient gets a code on it). A number that another patient has is a 422 on `mobile`; the same number as now too. A…
- Returns: `PersonalDetailsView`
- Error: `VALIDATION_ERROR` 422: Missing or invalid: `{names}` — `patient` or `mobile` missing or empty, `mobile` over 40 characters, or an unknown field. `fields` holds each one's text.
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `patient.edit_demographics` scope. An unknown patient ID gets the same answer.
- Error: `VALIDATION_ERROR` 422: Enter a valid 10-digit mobile number. — `mobile` isn't an Indian mobile number (10 digits starting 6-9, with or without `+91`, `91` or `0`; spaces, dots, hyphens and brackets are…
- Error: `CONFLICT` 409: This patient was changed after you opened it. Reload and try again. — `expected_modified` was sent and the record's `modified` is different now. No `fields`. Not in the OpenAPI file.
- Error: `VALIDATION_ERROR` 422: This is already the mobile number. — The new number (after normalising) is the patient's current one. `fields.mobile`.
- Error: `CONFLICT` 409: This number is being changed right now. Try again. — Another change to the same new number is running and didn't finish within 10 seconds. No `fields`. Not in the OpenAPI file.
- Error: `VALIDATION_ERROR` 422: A patient with this mobile number already exists. Open their record from Patients instead. — Another patient has this number (the database's unique key). `fields.mobile`.
- Note: No code is sent: the clinic has the number from the patient. The number is stored as `+91XXXXXXXXXX`.
- Note: `expected_modified`: send the `modified` from `details` (or from the last `update_details` or `change_mobile` answer), exactly as received. Left out or `null`: no check, the last save wins.
- Note: The answer is the same `PersonalDetailsView` as `details`, read after the save: the new `mobile`, a new `modified`, and `last_changed` set to this staff member and now (the mobile now counts as a profile field).
- Note: Side effects: - Every app sign-in of the patient ends (only if the patient has an app account). The patient's next sign-in uses the new number and gets a code on it. - The patient's contact record gets the new number as its primary mobile; the old number is removed from it. A landline stays. - Audit entry `patient.mobile_changed` with the old and new number…
- Note: A number already held by another patient is refused with the "Add patient" wording, so staff learn that the number is registered. Two changes to one number at once run one after the other: one 200 and one 422.
- Note: Rate limit 30 an hour. No `Idempotency-Key`: a retry after a lost answer gets 409 (with the old `expected_modified`) or "This is already the mobile number." (without it). Either way, reload `details`.
- Note: Decision 0090 is marked "proposed" with open questions for Dhruv (takeover, staff setting their own number). The behaviour above is what the code on common-dev does. Example (built from the code), request: ```json {"patient": "FXO-0001", "mobile": "98765 43210", "expected_modified": "2026-12-15 10:20:30.123456"} ``` Answer: ```json {"patient": "FXO-0001", "…

## Comments and activity

### patient.comments
- GET `portal.patient.comments`; capability `comment.view`
- Purpose: The patient's shared comment thread, newest first (FRD: author, text and time).
- Inputs: `patient` string (required); `limit` integer; `before` string \
- Returns: `CommentsPage`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `comment.view` scope. An unknown patient ID gets the same answer.
- Error: `VALIDATION_ERROR` 422: That page marker isn't valid. — `before` isn't a cursor this endpoint gave out. `fields.before`.
- Note: One thread per patient, shared by every staff member who may see it. The assessment page shows the same thread.
- Note: Newest first. `limit` is the page size: default 20, at most 50. A value above 50 gives 50, below 1 gives 1 (no error).
- Note: Paging: pass `next` as `before` to get the following page. `next` is `null` on the last page. Treat it as opaque. It is `<created>|<comment id>`, with the time in site time, not UTC. An empty `before` means the first page.
- Note: `text` is plain text, stored exactly as typed (trimmed). Show it as text, never as HTML. It can hold line breaks.
- Note: `author_name` is the author's name when the comment was written (from their staff record, else their user's full name, else "Staff member"). It is never an email address.
- Note: `created_at` is UTC ISO with milliseconds.
- Note: `can_delete` is true only for the signed-in user's own comment within 15 minutes of `created_at`. `deletable_until` (UTC ISO with milliseconds) is `created_at` + 15 minutes on the user's own comments, even after that time has passed, and `null` on everyone else's. Hide the delete action when `can_delete` is false.

### patient.add_comment
- POST `portal.patient.add_comment`; capability `comment.add`; rate limit 60/h; send `Idempotency-Key`
- Purpose: 'Type a comment first' (422) when it is empty.
- Returns: `Added`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `comment.add` scope. An unknown patient ID gets the same answer. Checked before the text.
- Error: `VALIDATION_ERROR` 422: Type a comment first — `text` is empty or only spaces. `fields.text`. The wording is the FRD's and has no full stop.
- Error: `VALIDATION_ERROR` 422: A comment can have at most 2000 characters. — `text` is longer than 2,000 characters after trimming. `fields.text`.
- Note: The text is trimmed and stored exactly as typed otherwise (no HTML cleaning). Show it as plain text.
- Note: A comment can't be edited. Its author can delete it for 15 minutes (`delete_comment`).
- Note: The answer is the new comment as `comments` shows it: `can_delete` is true and `deletable_until` is `created_at` + 15 minutes. Put it at the top of the thread.
- Note: Idempotency-Key: a retry with the same key within 24 hours returns the first comment and adds no second one. Use a new key for each new comment.
- Note: Rate limit: 60 comments an hour per user (a rolling hour), then 429 `RATE_LIMITED`.
- Note: Side effects: an audit entry `comment.added` with the comment's ID only (the text is health information and is never copied into the audit log). The activity timeline shows it as "Added a comment". No notification is sent to anyone.

### patient.delete_comment
- POST `portal.patient.delete_comment`; capability `comment.add`
- Purpose: The author, within 15 minutes of writing it (409 `CONFLICT` after that; 403 for anyone else).
- Returns: `Deleted`
- Error: `NOT_FOUND` 404: This comment doesn't exist any more. — No comment has this ID (never existed, or already deleted).
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The comment's patient is outside the user's `comment.add` scope.
- Error: `FORBIDDEN` 403: Only the person who wrote a comment can delete it. — The signed-in user didn't write it. This holds for every role, Business Admin included.
- Error: `CONFLICT` 409: A comment can be deleted only within 15 minutes of writing it. — 15 minutes or more have passed since `created_at` (server clock).
- Note: Takes the comment ID only, not the patient.
- Note: `{"deleted": true}` means it is gone for good: it isn't kept anywhere, not even in Frappe's deleted-documents list. Remove it from the thread.
- Note: Two deletes of the same comment at once: one gets 200, the other 404. Treat a 404 here as already deleted.
- Note: Use `deletable_until` from `comments` to hide the action in time. The server decides by its own clock, so a click in the last seconds can still get 409.
- Note: Side effects: an audit entry `comment.deleted` (comment ID only). The timeline then shows "Deleted a comment"; the earlier "Added a comment" stays. No notification.

### patient.activity
- GET `portal.patient.activity`; capability `comment.view`
- Purpose: The patient's change history as sentences, newest first. Only actions with a sentence are shown.
- Inputs: `patient` string (required); `limit` integer; `before` string \
- Returns: `ActivityPage`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `comment.view` scope. An unknown patient ID gets the same answer.
- Error: `VALIDATION_ERROR` 422: That page marker isn't valid. — `before` isn't a cursor this endpoint gave out. `fields.before`.
- Note: The patient's change history, built from the audit log. Newest first. It needs `comment.view`, like the comments: the panel is one.
- Note: `limit`: default 20, at most 50. A value above 50 gives 50, below 1 gives 1 (no error).
- Note: Paging: pass `next` as `before` for the following page; `null` on the last page. Treat it as opaque. It is `<UTC time>|<entry id>`, and a cursor from `comments` is refused here. An empty `before` means the first page.
- Note: `at` is UTC ISO with milliseconds: the time the action was recorded.
- Note: `who`: the staff member's name (from their staff record); `"Patient"` when the patient did it in the app; `"System"` for anything else, including a user with no staff record (such as Administrator). Never a user ID or email.
- Note: `text` is one plain-text sentence. Values in it come from users, so show it as text, never as HTML. A value missing from an old entry shows as "—". The entry's details are never returned.
- Note: `id` is the audit entry's ID. Use it only as a list key.

## OASIS assessment

### assessment.submit
- POST `portal.assessment.submit`; capability `assessment.edit`; send `Idempotency-Key`
- Purpose: 'Submit for the patient': submits an assessment the patient hasn't, with at least 3 of sections 1-5 answered. Unanswered questions stay "Not answered". Save changes first: this writes no answer. Refused once submitted, and with CONFLICT when someone else saved answers since the last read.
- Returns: `Record`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `assessment.edit` scope. An unknown patient ID gets the same answer.
- Error: `CONFLICT` 409: Someone else changed this assessment since you opened it. Reload it and make your changes again. — `expected_modified` does not match the stored token (also a missing one when answers exist, or one sent when there is no assessment yet). C…
- Error: `VALIDATION_ERROR` 422: This assessment is already submitted. — Submitted before, by the patient or by staff (also after any re-take). `fields.submit`.
- Error: `VALIDATION_ERROR` 422: Complete at least 3 of the 5 sections before submitting. — Fewer than 3 of sections 1-5 have an answer that scores. Also when there is no assessment yet. `fields.submit`.
- Note: "Submit for the patient" for an assessment the patient hasn't submitted. It writes no answer: save changes with `save` first, then submit with the `answers_modified` that save returned.
- Note: "3 of the 5 sections" means 3 of domains 1-5 with something that scores, not 3 `done` sections. One scoring answer is enough for a section. Section 1 with only weight, or only height, has nothing that scores (BMI needs both; waist scores alone). Skipped sections and section 6-7 values don't count.
- Note: Unanswered questions stay "Not answered": unlike the app's submit, nothing is turned into a skip, and an empty section stays `not_reached`.
- Note: After a submit: `submitted_at` is set, `submitted_by_clinic` is `true`, and the status becomes "Pending clinic", or "Onboarding complete" when section 6 and section 7 already have values. A "Skip for now" is ended by the submit, but `skipped_at` stays. The score now shows (when the Gender is Male or Female). `round` stays 0, and `next_retake_due` is set to…
- Note: The patient can then update sections 1-5 in the app, and start re-takes. Staff have no submit for a re-take.
- Note: Side effects: audit `assessment.saved` with `submitted: true` and source `clinic`, and a kept submission record (kind "Clinic submit"). No notification to staff. When this completes all 7 sections for the first time and there is a score, the patient gets the "OASIS score" push "Your OASIS score is complete" (audited `assessment.completed`).
- Note: Idempotent with `Idempotency-Key`: a retry with the same key returns the first answer. A retry without the key after a success gets "This assessment is already submitted."

### assessment.history
- GET `portal.assessment.history`; capability `assessment.view`
- Purpose: 'Score over time': one row per submitted assessment (onboarding, then each re-take), newest first.
- Inputs: `patient` string (required)
- Returns: `History`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `assessment.view` scope. An unknown patient ID gets the same answer.
- Note: "Score over time": one row per submitted round, newest first. Round 0 is onboarding; 1, 2, … are re-takes. `rounds` is empty until the assessment is submitted. A re-take in progress has no row.
- Note: `submitted_at` (UTC) is when that round was submitted (onboarding, or that re-take), not when it ended.
- Note: The newest row is the current round, scored on every read (like `get`'s `score`, same `percent`), so it follows rule, lab value and Gender changes. Older rows keep the score they had when the next re-take was submitted: with section 6-7 values and lab values as they were then, and the rules of then (`version`). They never change.
- Note: `percent`, `points`, `max`, `band` and `version` are `null` for a round without a score (fewer than 3 scoring domains of 1-5, or a Gender other than Male or Female at the time). `domains` then is `[]`.
- Note: `domains` lists only the domains that counted (those with a `max`), by number, with `points` and `max`. A domain left out (skipped, or 6/7 with nothing entered) has no entry.
- Note: `change` is this row minus the row below it (the round before): `points` in points, `percent` in percentage points, both signed whole numbers. Negative means the score went down ("↓ 6 points" is `points: -6`). It is `null` for the oldest row, or when either row has no score. Rows scored with different rule versions are still compared.
- Note: Read only.

## Health data

### health.summary
- GET `portal.health.summary`; capability `patient.view`
- Purpose: Latest, last six readings, trend of each kind, and "Check at next visit" on the height.
- Inputs: `patient` string (required)
- Returns: `HealthData`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `patient.view` scope. An unknown patient ID gets the same answer.
- Note: `items` always has five entries, in this order: weight, waist, height, body_fat, muscle_mass.
- Note: Units: weight in kg, waist and height in cm, body fat and muscle mass in %. Values have one decimal at most.
- Note: `recent` is the last six readings, newest first. `latest` is the first of them, or `null` when there are none (`recent: []`).
- Note: Readings come from three sources: the clinic (the portal), the patient (the app) and the OASIS assessment. There is one reading per kind, day and source, so a day can have two or three. On one day the clinic's comes first, then the assessment's, then the app's.
- Note: `measured_on` is a clinic day (`YYYY-MM-DD`).
- Note: `added_by` is `patient` for an app reading, and for an assessment reading saved by the patient's own account. Everything else is `clinic` (show "Recorded at clinic").
- Note: `trend` compares the newest reading with the one after it in `recent` (`up`, `down`, `same`), which can be another source on the same day. It is `null` with fewer than two readings.

### health.history
- GET `portal.health.history`; capability `patient.view`
- Inputs: `patient` string (required); `kind` `"weight"` \; `period` `"1W"` \
- Returns: `History`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `patient.view` scope. An unknown patient ID gets the same answer.
- Note: `period`: `1W`, `1M`, `3M`, `6M` are the last 7, 31, 92 and 183 clinic days, today included.
- Note: `points` are for the chart: one a day within the period, oldest first. On a day with several readings the clinic's is used, then the assessment's, then the app's.
- Note: `enough` is false with fewer than two points: show "Not enough data yet".
- Note: `readings` is the history list: every reading of the kind from all time (not only the period), newest first, at most 100. A day can appear more than once, one row per source. `added_by` is as in `summary`.
- Note: `unit` and the units are as in `summary` (kg, cm or %). Dates are clinic days.

### health.record
- POST `portal.health.record`; capability `measurement.record`; rate limit 60/h; send `Idempotency-Key`
- Purpose: Weight, waist or height, for the clinic's patient. A weight or waist reading also updates the OASIS answer until the assessment is submitted.
- Returns: `Recorded`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `measurement.record` scope. An unknown patient ID gets the same answer.
- Error: `VALIDATION_ERROR` 422: Enter a number from {low} to {high} {unit}. — The value is out of range: weight 30 to 250 kg, waist 50 to 200 cm, height 120 to 220 cm. `fields.value`.
- Error: `VALIDATION_ERROR` 422: Missing or invalid: {names} — Input checks. This includes `kind` body_fat or muscle_mass (use `record_body_comp`) and any extra key, such as `unit` or `measured_on` ("Ex…
- Note: Weight, waist or height. Send the value in kg (weight) or cm (waist, height). No other unit is taken.
- Note: The value is rounded once to one decimal (half up) and then checked, so 29.96 kg is saved as 30.0.
- Note: `measured_on` is always today (clinic day). The endpoint takes no date, so a future or past date can't be sent.
- Note: The source is the clinic (`added_by: "clinic"`). A second clinic reading of the same kind today replaces the first (audit `replaced`). Readings from the app or the assessment that day stay as their own rows. On that day the clinic's reading is the one shown first and used for the chart.
- Note: Two people at once: the patient is locked, so the saves run one after the other and the last one stays. No 409 `CONFLICT` of its own; the 409s in the shared list are the `Idempotency-Key` ones.
- Note: Reply: `item` is the kind's `summary` entry after the save. `care_team_told` is always false here (only a patient's height change in the app tells the care team).
- Note: A height reading sets the patient's latest height and clears "Check at next visit".

### health.record_body_comp
- POST `portal.health.record_body_comp`; capability `measurement.record_body_comp`; rate limit 60/h; send `Idempotency-Key`
- Purpose: Body fat or muscle mass: also the endocrinologist's.
- Returns: `Recorded`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `measurement.record_body_comp` scope. An unknown patient ID gets the same answer.
- Error: `VALIDATION_ERROR` 422: Enter a number from {low} to {high} %. — The value is out of range: body fat 3 to 70 %, muscle mass 10 to 70 %. `fields.value`.
- Error: `VALIDATION_ERROR` 422: Missing or invalid: {names} — Input checks. This includes `kind` weight, waist or height (use `record`) and any extra key, such as `unit` or `measured_on`.
- Note: Body fat or muscle mass, in %. It is a separate endpoint so the endocrinologist can record these two only.
- Note: The rules are as in `record`: rounded once to one decimal, then checked; today's date only; source clinic; a second clinic reading today replaces the first; no 409 `CONFLICT` of its own.
- Note: It never changes the OASIS answers and tells nobody. `care_team_told` is always false.
- Note: Audit `measurement.recorded`. Rate limit 60 an hour. Send an `Idempotency-Key`.

## Wellbeing

### wellbeing.history
- GET `portal.wellbeing.history`; capability `wellbeing.view`
- Purpose: The last ten logs, newest first: Date, Mood, Hunger, Side effects ("—" when none). Empty: "Nothing logged yet."
- Inputs: `patient` string (required)
- Returns: `History`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `wellbeing.view` scope. An unknown patient ID gets the same answer.
- Note: The patient's last ten logs, newest day first. There is one log per patient and day. No window and no paging: the ten newest, however old. `logs: []` means nothing was ever logged ("Nothing logged yet.").
- Note: `date` is the clinic day (`YYYY-MM-DD`) the log is for.
- Note: `mood` is one of "Very good", "Good", "Okay", "Bad", "Very bad". `mood_group` maps it: Very good and Good are `good`, Okay is `neutral`, Bad and Very bad are `bad`. It is `null` only for a mood outside these five.
- Note: `hunger` is "Increased" or "Decreased", as stored.
- Note: `side_effects` lists the chosen items in the order the patient chose them. `id` is the master item (a Complaint name). `label` is its text in the Complications & side effects master, or the `id` when it has none. An item made inactive since still shows.
- Note: `other` is the patient's "Other" text (at most 120 characters), or `null`.
- Note: `side_effects_text` joins the labels and then Other with ", ". It is "—" when there are none.

### wellbeing_flags.flags
- GET `portal.wellbeing_flags.flags`; capability `wellbeing.view`
- Inputs: `page` integer; `page_size` integer
- Returns: `Flags`
- Note: One row per open flag, for the patients the user reaches with `wellbeing.view`. A patient has at most one open flag. `rows: []` means "No open wellbeing flags."
- Note: What raises a flag: a saved wellbeing log (app) whose mood is "Very bad", or that holds a side effect marked red flag in the master. A later log adds its new reasons to the open flag. Only `action` closes a flag. A log edited to lose its reasons leaves the flag open.
- Note: Order: `since` newest first, then the flag ID, newest first. `total` counts all open flags in scope. `page` and `page_size` are 1-based paging (at most 50 a page). A page past the end has `rows: []`.
- Note: `flag` is the flag's ID. Send it to `action`.
- Note: `entries`: one per reason, in the order the reasons were added. `reason` is the side effect's master name (its Complaint name), or "Very bad mood". `days` is the run of consecutive logged days with that reason, ending at the last day it was logged, counted over 60 days before the flags' last days ("Persistent nausea · 3 days"). It can be 0 when the logs wer…
- Note: `since` is a clinic day (`YYYY-MM-DD`): the earliest day the flag covers. It can move earlier when an edit of one of the two previous days adds a reason.
- Note: `escalated` is true once the front desk escalated it ("Escalated by front desk"). `escalated_by` is that user's full name, else `null`.

### wellbeing_flags.action
- POST `portal.wellbeing_flags.action`; capability `wellbeing_flag.action`
- Returns: `Done`
- Error: `NOT_FOUND` 404: We can't find this wellbeing flag. — No flag has this ID. Checked before the scope.
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The flag's patient is outside the user's `wellbeing_flag.action` scope.
- Error: `CONFLICT` 409: This flag has already been actioned. — The flag is no longer open: someone marked it actioned first, or this is a retry.
- Note: "Mark actioned". Order of checks: capability, then the flag (404), then the scope, then the state (409).
- Note: Two people at once: the patient is locked for the change, so the first wins and the second gets 409 `CONFLICT`. Reload the list. No `Idempotency-Key`: a retry after success also gets this 409.
- Note: Reply: `flag` is the flag's ID, `status` is "Actioned", `at` is the action time (UTC ISO with milliseconds).
- Note: Effects: the flag leaves `flags`, the patients list's `flag` column becomes `null` and the patient leaves the Flagged chip. An escalated flag can be actioned too.
- Note: Later logs: a day and reason this flag covered never raise a flag again (an edit of that day's hunger, say, opens nothing). A new reason or a new day opens a new flag.
- Note: Audit `wellbeing_flag.actioned`, with the reasons ("Actioned the wellbeing flag ({reasons})" in the activity). No notification.

### wellbeing_flags.escalate
- POST `portal.wellbeing_flags.escalate`; capability `wellbeing_flag.escalate`
- Returns: `Done`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `wellbeing_flag.escalate` scope. An unknown patient ID gets the same answer. Checked first.
- Error: `CONFLICT` 409: This patient has no open wellbeing flag. — The patient has no open flag, for example it was actioned meanwhile.
- Error: `CONFLICT` 409: This flag has already been escalated. — The open flag is already escalated (by anyone, or a retry).
- Note: The front desk escalates a patient's open flag. It takes the patient, not the flag ID.
- Note: Two people at once: the patient is locked, so the first wins and the second gets "This flag has already been escalated." No `Idempotency-Key`.
- Note: Reply: `flag` is the flag's ID, `status` stays "Open" (escalating doesn't close it), `at` is the escalation time (UTC ISO with milliseconds).
- Note: The flag shows `escalated: true` and `escalated_by` (the user's full name) in `flags`.
- Note: Notification (bell) to the endocrinologists on the patient's care team (active members, active staff): title "Wellbeing flag escalated", body "{escalated_by} escalated {patient}'s wellbeing flag ({reasons})." `{escalated_by}` is the user's full name, `{patient}` the patient's name, `{reasons}` the flag's reasons joined with ", ". With no endocrinologist on…
- Note: Audit `wellbeing_flag.escalated`, with the reasons ("Escalated the wellbeing flag ({reasons})" in the activity).
- Note: For reference, when a flag opens or gains a reason (from the patient's app), the same endocrinologists get "New wellbeing red flag", body "{patient} logged {reasons}.", and the audit is `wellbeing_flag.raised`. Never on every save.

## Nutrition and diet plans

### nutrition.macro_targets
- GET `portal.nutrition.macro_targets`; capability `food_log.view`
- Purpose: Macro targets (Diet §7) for the patient, and Daily targets on the diet plan (Diet:923).
- Inputs: `patient` string (required)
- Returns: `PatientTargets`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `food_log.view` scope. An unknown patient ID gets the same answer.
- Note: Values are whole numbers: `calories` in kcal, `protein`, `carbohydrate`, `fat` and `fibre` in grams.
- Note: `current` is the targets in force today: the last save on or before today (clinic day, site time zone). It is `null` when nothing has been saved yet.
- Note: `history` lists every save, newest first by `effective_from`, and includes `current`. There is at most one row per clinic day. Each row applies from its `effective_from` (`YYYY-MM-DD`, clinic day) until the next row's day, so earlier days keep the targets they had then.
- Note: `set_by_name` is the full name of the person who saved the row ("Personalised target set by {name}"). `template` is the name of the diet template applied before the save, stored as plain text. It is `null` when none was applied. It is not a link: renaming or deleting the template does not change it.
- Note: `warning` is the 4 / 4 / 9 check on `current`, or `null` (see `save_macro_targets`). It is always `null` when `current` is `null`.
- Note: `had_consult` is true when the patient has an attended visit (status Completed) with a practitioner who is a dietitian now. The free trial counts if it was such a visit. When it is false, `save_macro_targets` refuses with "Book a dietitian consult first — this patient uses the general RDA guide." Use it to disable Save. Targets saved earlier stay, even if t…
- Note: Read only.

### nutrition.save_macro_targets
- POST `portal.nutrition.save_macro_targets`; capability `macro_target.edit`
- Purpose: Save targets (Diet §7.4): today's targets for the patient, replacing any saved earlier today. Whole numbers only. `template`: the name of the template applied, if any (Apply template copies the values in the browser).
- Returns: `Saved`
- Error: `VALIDATION_ERROR` 422: Missing or invalid: {names} — A value is missing, not a number, or has a fraction (pydantic). `{names}` lists the bad fields. Whole-number floats like `1500.0` and numer…
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `macro_target.edit` scope. An unknown patient ID gets the same answer.
- Error: `VALIDATION_ERROR` 422: Book a dietitian consult first — this patient uses the general RDA guide. — The patient has no attended dietitian visit (`had_consult` is false). `fields.patient`. This is checked before the values, so it wins whate…
- Error: `VALIDATION_ERROR` 422: {Label} must be a whole number between {low} and {high}. — A value is out of range. `fields.<field>`. Only the first bad field is named, in the order calories, protein, carbohydrate, fat, fibre.
- Note: Order of checks: input validation (422 "Missing or invalid"), then scope (403), then the consult rule, then the ranges.
- Note: `effective_from` is always today's clinic day (`YYYY-MM-DD`, site time zone). You can't choose it: no past or future dates. The targets apply from today until the next save. Earlier days keep their old targets.
- Note: A second save on the same clinic day replaces that day's row. It does not add a new one. `history` keeps one row for the day, and the last save wins.
- Note: `template`: the name of the diet template that "Apply template" used. The browser copies the five numbers itself (from `portal.masters.diet_templates`). No endpoint applies a template. The server only stores the name, after collapsing whitespace. An empty or blank value is stored as `null`. The name is not checked against the templates. Send `null` if the d…
- Note: `warning` (Diet:805): the kcal from protein, carbohydrate and fat (`energy` = 4 × protein + 4 × carbohydrate + 9 × fat), compared with `calories`. It is set only when the difference is **more than** 15% of `calories`. Exactly 15% gives no warning. `percent` is the difference as a whole percent, rounded. `message` is "Protein, carbohydrate and fat add up to…
- Note: Side effects: an audit entry `macro_target.saved`, with the five values, `effective_from`, `template` and `before` (the values it replaces: today's earlier save, else yesterday's targets, else `null`). The new targets drive the patient's app food log (ring, bars and meal targets) from today at once. No notification is sent.
- Note: Concurrency: saves for one patient run one at a time (the Patient row is locked). Two dietitians saving on the same day get no 409. The later save replaces the earlier one.

### foods.search
- GET `portal.foods.search`; capability `diet_plan.edit`; rate limit 120/m
- Inputs: `q` string (required); `page` integer
- Returns: `Results`
- Error: `VALIDATION_ERROR` 422: Missing or invalid: {names} — `q` is missing or longer than 100 characters, or `page` is not between 1 and 50.
- Error: `NUTRITION_UNAVAILABLE` 503: Food search isn't available right now. Please try again in a moment. — The nutrition provider failed, or it isn't set up.
- Note: Searches the nutrition provider's foods only (Bon Happetee; for now a console provider with test foods). It never returns a patient's custom foods: those belong to the patient.
- Note: `q` is trimmed and its inner spaces are collapsed. Under 2 characters, the answer is `{"results": []}` and the provider is not called. Matching is not case-sensitive.
- Note: What is searched and the order of results are the provider's. The console provider matches foods whose name or an alias contains every word. It puts names that start with the first word first, then sorts by name. It returns 20 per page (inferred for the real provider: its documentation hasn't arrived).
- Note: `page` starts at 1, up to 50. There is no total or `has_more`: a page shorter than the page size (or empty) is the last one.
- Note: Each result has the food's default portion: `measure` (e.g. "katori"), `grams` (the weight of one such portion) and `calories` (whole kcal for one default portion, not per 100 g). For the per-100 g values and other portions, call `portal.foods.food`.
- Note: `food_type` is one of `veg`, `vegan`, `egg`, `non_veg`, or `null`.
- Note: Results are cached for 24 hours per query and page (site config `fx_nutrition_cache_seconds`), so provider changes can take up to a day to show.

### foods.food
- GET `portal.foods.food`; capability `diet_plan.edit`; rate limit 120/m
- Inputs: `id` string (required)
- Returns: `Food`
- Error: `NOT_FOUND` 404: We can't find this food. — The provider has no food with this `id`. A custom food's ID gets the same answer.
- Error: `NUTRITION_UNAVAILABLE` 503: Food search isn't available right now. Please try again in a moment. — The nutrition provider failed, or it isn't set up.
- Note: `per_100g` holds the values for 100 g of the food: `calories` in kcal (whole), `protein`, `carbs`, `fat` and `fibre` in grams. They are not per portion. For a portion: value × `grams` of that portion × quantity ÷ 100. The server rounds kcal to a whole number and grams of each macro to one decimal when it logs or plans a food.
- Note: `portions` are the measures the food can be served in. Each has a `measure` name and the `grams` in one of it. A portion with `measure` "grams" (1 g each) is always in the list, added by the server if the provider has none. So any food can be measured in grams.
- Note: `default_measure` is the portion that search results show. It is one of `portions`.
- Note: `aliases` are other names of the food (may be empty). `image` is a photo URL from the provider, or `null`.
- Note: Cached for 24 hours per food, like search.
- Note: Rate limit: 120 requests a minute per signed-in user. Then 429 `RATE_LIMITED`.

### foods.custom_foods
- GET `portal.foods.custom_foods`; capability `food_log.view`
- Inputs: `patient` string (required)
- Returns: `CustomFoods`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `food_log.view` scope. An unknown patient ID gets the same answer.
- Note: Lists the foods the patient added in the app ("Add food"). They belong to that patient only. Every custom food is returned, newest first. There is no paging.
- Note: The values are for one portion as the patient entered it: `quantity` of `measure` (e.g. 1 "bowl"). `calories` is whole kcal, and the macros are grams (`protein`, `carbs`, `fat`, `fibre` may be 0 when the patient left them blank). A custom food has no weight in grams.
- Note: `flagged` is true when `calories` is above 2,000 for that portion ("unrealistic values", for the dietitian to check). The food was still saved.
- Note: `times_used` is how many entries in the patient's food log use this food. Deleted entries don't count.
- Note: `added_on` is the creation time, UTC ISO with milliseconds like every other time (e.g. `2026-12-14T04:52:31.123Z`; fixed in !162, before that it was the site's local time).
- Note: Works when the nutrition API is down (no provider call). Read only: staff can't edit or delete custom foods.

### food_log.day
- GET `portal.food_log.day`; capability `food_log.view`
- Purpose: Food §10.1, §10.2. 'No food logged on <date>.' when `meals` hold no items.
- Inputs: `patient` string (required); `date` string (date) \
- Returns: `Day`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `food_log.view` scope. An unknown patient ID gets the same answer.
- Note: `date` is a clinic day `YYYY-MM-DD`. When it is left out, it is today (site time zone). Any date is accepted, including future days, which simply come back empty.
- Note: Read only. Staff never change a food log (Diet:1259). The numbers come from stored entries only, so this works when the nutrition API is down.
- Note: `targets` are the dietitian's macro targets in force on that day (`macro_targets`; past days keep theirs). Here carbohydrate is named `carbs`. When there are no targets, `targets`, `kcal_left`, `percent`, `chips` and every meal `target` are `null`.
- Note: `totals`: whole kcal; macros in grams, one decimal. Deleted entries count nowhere.
- Note: `kcal_left` = target − eaten kcal, never below 0. `percent` = eaten ÷ target kcal × 100, rounded (halves up). It can go above 100.
- Note: `chips` has one status per value: "In progress" for today (and any later day). For a past day it is "Met" (90-110% of the target, inclusive), "Under" or "Over".
- Note: `meals` follow the meal slots in display order (Masters). `key` is the slot key. A slot hidden from Today is left out when it has no food. Food logged in a slot that was removed later shows as an extra meal at the end, under its stored name, with `target: null`. It still counts in the totals.

### food_log.week
- GET `portal.food_log.week`; capability `food_log.view`
- Purpose: Food §10.3.
- Inputs: `patient` string (required); `date` string (date) \
- Returns: `Week`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `food_log.view` scope. An unknown patient ID gets the same answer.
- Note: `date` is any clinic day `YYYY-MM-DD` in the wanted week (default today). The week is Monday to Sunday of that day.
- Note: `days` always has 7 entries, Monday first. `logged` is true when the day has at least one entry that isn't deleted. `future` is true for days after today (show them greyed out).
- Note: `days_logged` counts the logged days of the week.
- Note: `averages` are per logged day (days with no food are left out): kcal whole (halves up), macros one decimal. `null` when no day is logged.
- Note: `average_targets` is the average of the logged days' own targets (targets can change mid-week). Days without targets are left out. `null` when no logged day had targets.
- Note: `meals_over_target` counts meals on the logged days whose eaten kcal is more than the meal's target. Meals without a target don't count.
- Note: `logged_from_plan` (C20) is the text "{n} of {m} planned meals" for the week's days up to today, today included (future days aren't counted; a past week counts all seven), e.g. "18 of 28 planned meals". A planned meal is a day and meal slot with at least one item in the diet plan live that day; it counts as logged when one of its items was logged from the p…

### food_log.photo
- GET `portal.food_log.photo`; capability `food_log.view`
- Purpose: The meal photo of a photo item's `photo` (Food:567's thumbnail, C18), as a short-lived link; only a photo that was logged and kept (Food:699). Audited.
- Inputs: `patient` string (required); `id` string (required)
- Returns: `Photo`
- Error: `VALIDATION_ERROR` 422: Missing or invalid: `{names}` — `patient` or `id` missing or over 140 characters.
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `food_log.view` scope. An unknown patient ID gets the same answer.
- Error: `NOT_FOUND` 404: We can't find this photo. — No photo scan with this `id`; the scan is another patient's; its photo wasn't kept or was never logged (only logged photos are shown to sta…
- Note: `id` is the `photo` value of a food log item (`portal.food_log.day`). Send the item's patient as `patient`.
- Note: `url` is a short-lived link to the meal photo (JPG or PNG, as the patient uploaded it). It works for anybody until it expires, so never store or log it. `url_expires_in` is 300 seconds: call again for a new link.
- Note: Only photos of items the patient logged, while Keep Meal Photos was on, can be seen. A scanned photo the patient never logged is deleted after 24 hours and was never visible to staff.
- Note: Audited on every call: `food_log.photo_viewed`. Not on the patient timeline.
- Note: Read only otherwise. No rate limit of its own. Example (built from the code): ```json {"url": "https://storage.example/patient-files/7c1e...jpg?X-Amz-Signature=...", "url_expires_in": 300} ```

### food_log.logged_days
- GET `portal.food_log.logged_days`; capability `food_log.view`
- Inputs: `patient` string (required); `start` string (date) (required); `end` string (date) (required)
- Returns: `Dots`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `food_log.view` scope. An unknown patient ID gets the same answer.
- Error: `VALIDATION_ERROR` 422: Choose up to two months. — `end` is before `start`, or `end` is more than 62 days after `start`. `fields.end`.
- Note: For the month view's dots. `start` and `end` are clinic days `YYYY-MM-DD`, both included. `end` may be up to 62 days after `start` (63 days in all), so a calendar month plus its overflow weeks fits in one call.
- Note: `days` lists the days that have at least one entry that isn't deleted, oldest first, as `YYYY-MM-DD`.
- Note: The scope check runs before the range check.

### diet_plans.plans
- GET `portal.diet_plans.plans`; capability `diet_plan.edit`
- Purpose: Diet plans list (Diet §8.1): only the dietitian's patients who had a dietitian consult.
- Inputs: `status` `"all"` \; `search` string \; `page` integer; `page_size` integer
- Returns: `PlanList`
- Note: Rows are the patients the user's `diet_plan.edit` scope reaches (for the Dietitian: patients whose care team they are on, role group "Dietitian") who had a dietitian consult. A consult means a visit marked attended ("Completed") with any practitioner who is a dietitian now, not only this user.
- Note: No patients in scope, or no dietitians on the site, gives an empty page (`patients: []`, `total: 0`), not an error.
- Note: Sorted by patient name, then patient ID. `total` counts all matching rows. `page` and `page_size` echo the request. A page past the end is empty.
- Note: `search` matches part of the patient's name or ID (`FXO-NNNN`). `%` and `_` are taken literally. Blank or spaces only means no search. Case is ignored (inferred: it follows the database collation).
- Note: `status` filter: - `published`: patients with a Published version (whether or not they also have a draft). - `draft`: patients with a draft and nothing published. - `not_set`: patients with neither.
- Note: Row `status` is "Published" when a published version exists, even if a newer draft is waiting (`has_draft: true` marks it) and even if that version's start date hasn't come yet. Otherwise "Draft" with a draft, else "Not set".
- Note: `last_published`: UTC ISO with milliseconds, when the newest version was published. `null` without one (show "—").

### diet_plans.plan
- GET `portal.diet_plans.plan`; capability `food_log.view`
- Inputs: `patient` string (required)
- Returns: `Builder`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `food_log.view` scope. An unknown patient ID gets the same answer.
- Note: Read only. Admin and the Endocrinologist can open it; only users with `diet_plan.edit` (the Dietitian) can change the plan. Show the builder read-only for others.
- Note: `had_consult: false` means no dietitian consult yet. Saving, copying and publishing are then refused with "Book a dietitian consult first — this patient uses the general RDA guide."
- Note: `targets`: the macro targets in force today (clinic day): `calories` in kcal, `protein`, `carbs`, `fat`, `fibre` in grams. `null` until targets are saved. Without targets there are no meal targets and no warnings, and publishing is refused.
- Note: `draft`: the one draft (status "Draft", `version`, `published_at` and `published_by_name` `null`). `null` when none.
- Note: `published`: the newest published version (status "Published"), even when its start date hasn't come and an older version is still the one the app shows. `null` before the first publish. To change it, save a draft (see `save_draft`).
- Note: `saved_at`: UTC ISO with milliseconds, the last change (a save, a copy or the publish). It is for display only: there is no conflict token. `saved_by_name` is who made that change.
- Note: `start_date` is a clinic day `YYYY-MM-DD`. `published_at` is UTC ISO with milliseconds.

### diet_plans.save_draft
- POST `portal.diet_plans.save_draft`; capability `diet_plan.edit`; rate limit 30/m; send `Idempotency-Key`
- Purpose: Saves the whole draft (Diet:1007). Not shown to the patient.
- Returns: `Builder`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `diet_plan.edit` scope. An unknown patient ID gets the same answer.
- Error: `VALIDATION_ERROR` 422: Book a dietitian consult first — this patient uses the general RDA guide. — No dietitian consult (`had_consult` false). Checked first, and again after waiting for the patient lock. `fields.patient`.
- Error: `VALIDATION_ERROR` 422: The start date can't be in the past. — `start_date` is before today (clinic day). `fields.start_date`.
- Error: `VALIDATION_ERROR` 422: Choose one of the meals. — A `meal_times` key isn't a meal slot. `fields.meal_times`.
- Error: `VALIDATION_ERROR` 422: Enter a time as HH:MM. — A `meal_times` value isn't a valid `HH:MM` time. `fields.meal_times`.
- Error: `VALIDATION_ERROR` 422: Choose one of the plan's days. — A `day` doesn't fit the mode: anything but `"all"` when `same_every_day` is true, or `"all"` when it is false. `fields.days`.
- Error: `VALIDATION_ERROR` 422: Choose one of the meals. — A `meal` isn't a current meal slot key. `fields.meal`.
- Error: `VALIDATION_ERROR` 422: Each day and meal can be sent once. — The same day and meal appear twice. `fields.meal`.
- Error: `VALIDATION_ERROR` 422: Enter a quantity more than 0, up to 1000. — A new item without `quantity`, or one that is 0 after rounding to 2 decimals (e.g. 0.004). `fields.quantity`.
- Error: `NOT_FOUND` 404: We can't find this food. — A new item's `food_id` isn't a food of the food API. No `fields`.
- Error: `VALIDATION_ERROR` 422: Choose one of this food's measures. — A new item's `measure` is missing or isn't one of the food's measures. `fields.measure`.
- Error: `NUTRITION_UNAVAILABLE` 503: Food search isn't available right now. Please try again in a moment. — The food API is down while working out a new item. Items sent as `row` never call it.
- Error: `NOT_FOUND` 404: We can't find this item in the plan. — A `row` isn't an item of this patient's draft (or, with no draft, of the published version). No `fields`.
- Note: **Saves the whole plan.** The header, the meal times and every item. Items and days not sent are removed. The response is the full builder, as in `plan`.
- Note: Days: with `same_every_day` true send one day `"all"`; with it false send `"mon"` to `"sun"` (days not sent are empty). Switching the mode keeps only the days sent, so send the days you want (e.g. seven copies of the one day).
- Note: Items: - New: `food_id`, `measure`, `quantity` (and an optional `note`). The server works out the values from the food API. Values are never sent. - Kept: `row` (and `note`). It keeps its stored values and ID with no API call, so a saved plan can be reordered, moved and saved while the food API is down. `food_id`, `measure` and `quantity` are ignored on a k…
- Note: **Editing a published plan.** With no draft, a save starts a new one. Rows of the published version sent as `row` are copied as new items; the published version never changes and stays live until the new one is published. Once a draft exists, `row` must name a draft item.
- Note: `plan_name`: spaces are collapsed; blank becomes `null`. `meal_times`: only times that differ from the slot's default are stored; `null` or `{}` clears them.
- Note: A draft is never shown to the patient. Nobody is notified.
- Note: **No conflict check.** Saves for a patient run one at a time, and the last one wins whole (never a mix of two saves). There is no `modified` token and no 409 `CONFLICT`: two people saving at once overwrite each other. Reload with `plan` if that matters.

### diet_plans.copy_day
- POST `portal.diet_plans.copy_day`; capability `diet_plan.edit`; send `Idempotency-Key`
- Purpose: 'Copy day to…' (Diet:997): replaces the ticked days' meals.
- Returns: `Builder`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `diet_plan.edit` scope. An unknown patient ID gets the same answer.
- Error: `VALIDATION_ERROR` 422: Book a dietitian consult first — this patient uses the general RDA guide. — No dietitian consult. `fields.patient`.
- Error: `NOT_FOUND` 404: This patient has no draft diet plan yet. — No draft. Save one first. No `fields`.
- Error: `VALIDATION_ERROR` 422: Turn off 'Same every day' to copy a day. — The draft has `same_every_day` on. `fields.from_day`.
- Error: `VALIDATION_ERROR` 422: Choose one of the plan's days. — `to_days` includes `from_day`. `fields.to_days`.
- Note: **Replaces** each day in `to_days` with copies of `from_day`'s meals, items and notes. An empty `from_day` empties those days. Other days are unchanged.
- Note: It works on the saved draft: save unsaved edits first, or they are lost when the screen reloads from the response.
- Note: Copies are new items (new `row` IDs) with the stored values, no food API call. A day sent twice in `to_days` counts once.
- Note: Response: the full builder, as in `plan`.
- Note: Side effect: an audit entry `diet_plan.draft_saved` with the item count. No patient notification.
- Note: Send an `Idempotency-Key`: a retry with the same key returns the first answer instead of copying again.

### diet_plans.copy_meal
- POST `portal.diet_plans.copy_meal`; capability `diet_plan.edit`; send `Idempotency-Key`
- Purpose: 'Copy meal to…' (Diet:999): adds the meal's items to each chosen meal, within 15 a meal.
- Returns: `Builder`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `diet_plan.edit` scope. An unknown patient ID gets the same answer.
- Error: `VALIDATION_ERROR` 422: Book a dietitian consult first — this patient uses the general RDA guide. — No dietitian consult. `fields.patient`.
- Error: `NOT_FOUND` 404: This patient has no draft diet plan yet. — No draft. No `fields`.
- Error: `VALIDATION_ERROR` 422: Choose one of the plan's days. — `day` doesn't fit the draft's mode (`"all"` only when Same every day is on; `"mon"` to `"sun"` when off). `fields.day`.
- Error: `VALIDATION_ERROR` 422: Choose one of the meals. — `meal` isn't a current meal slot key. `fields.meal`.
- Error: `VALIDATION_ERROR` 422: Choose one of the plan's days. — A `to` day doesn't fit the mode. `fields.to`.
- Error: `VALIDATION_ERROR` 422: Choose one of the meals. — A `to` meal isn't a current meal slot key. `fields.to`.
- Error: `VALIDATION_ERROR` 422: Each day and meal can be sent once. — A `to` place is the source meal itself, or appears twice. `fields.to`.
- Error: `VALIDATION_ERROR` 422: A meal can have up to 15 items. — A `to` meal would have more than 15 items after the copy. `fields.to`.
- Note: **Adds** the source meal's items (with their notes) after each target meal's own items. Nothing is replaced.
- Note: Targets can be on the same day or other days.
- Note: Copies are new items with the stored values, no food API call. An empty source meal copies nothing; the call still succeeds and is audited.
- Note: Like `copy_day`, it works on the saved draft. Response: the full builder.
- Note: Side effect: an audit entry `diet_plan.draft_saved`. No patient notification.
- Note: Send an `Idempotency-Key`: without one, a retried call adds the items twice.

### diet_plans.portion
- GET `portal.diet_plans.portion`; capability `diet_plan.edit`; rate limit 120/m
- Purpose: Cal and macros for the chosen quantity and measure (Diet:973). 404 for an unknown food, 422 for a measure it doesn't have, 503 when the API is down.
- Inputs: `id` string (required); `measure` string (required); `quantity` number (required)
- Returns: `Item`
- Error: `VALIDATION_ERROR` 422: Enter a quantity more than 0, up to 1000. — `quantity` is 0 after rounding to 2 decimals (e.g. 0.004). `fields.quantity`.
- Error: `NOT_FOUND` 404: We can't find this food. — `id` isn't a food of the food API. No `fields`.
- Error: `VALIDATION_ERROR` 422: Choose one of this food's measures. — `measure` isn't one of the food's measures. `fields.measure`.
- Error: `NUTRITION_UNAVAILABLE` 503: Food search isn't available right now. Please try again in a moment. — The food API is down. Retry later.
- Note: For the 'Add a food item' preview. It saves nothing: `save_draft` works the values out again from `food_id`, `measure` and `quantity`.
- Note: `measure` is one of the food's measures from `portal.foods.food`. `"grams"` always works.
- Note: `quantity` comes back rounded to 2 decimals. `grams` is the portion's weight (one decimal). `calories` is whole Cal; macros are grams, one decimal.
- Note: Only API foods. Food details are cached (24 hours by default), so repeat calls are cheap.
- Note: Rate limit 120 a minute per user.

### diet_plans.publish
- POST `portal.diet_plans.publish`; capability `diet_plan.publish`; send `Idempotency-Key`
- Purpose: Publish (Diet:1011): live in the app from the start date; the patient told 'Your diet plan was updated by <dietitian>' (Diet:1013). 422 'Save macro targets first.', the consult message, a start date now past, or a day with no food; 404 without a draft.
- Returns: `Builder`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `diet_plan.publish` scope. An unknown patient ID gets the same answer.
- Error: `VALIDATION_ERROR` 422: Book a dietitian consult first — this patient uses the general RDA guide. — No dietitian consult. `fields.patient`.
- Error: `VALIDATION_ERROR` 422: Save macro targets first. — No macro targets in force today (clinic day). `fields.patient`.
- Error: `NOT_FOUND` 404: This patient has no draft diet plan yet. — No draft. Also a retry without `Idempotency-Key` after a publish that succeeded (the draft is gone). No `fields`.
- Error: `VALIDATION_ERROR` 422: The start date can't be in the past. — The draft's start date has passed since it was saved. Save it with a new start date. `fields.start_date`.
- Error: `VALIDATION_ERROR` 422: Add at least one food to every day before publishing. — A planned day has no food: the one day when Same every day is on, else any of Monday to Sunday. `fields.days`.
- Note: The draft becomes the next version: highest version number for this patient + 1, starting at 1. It gets status "Published", `published_at` (UTC ISO with milliseconds) and `published_by_name`. The previous Published version becomes "Replaced". Published versions never change.
- Note: Response: the full builder with `draft: null`, `published` the new version, and `versions` updated.
- Note: **What the app sees:** the newest published version whose start date is today or earlier (clinic day). A version with a later start date isn't live until then; the previous version stays live meanwhile, and `versions` shows which is `live`. Before the first version starts there is no plan. (The app's diet plan screen, C20, follows this rule.)
- Note: **The patient is told** (after the commit; a failed publish tells nobody): a bell notification titled "Diet plan updated", with the body "Your diet plan was updated by {dietitian}". `{dietitian}` is the publisher's full name. The same text goes by push, only if the patient's "Diet plan updates" setting is on; the bell is always written. The first publish al…
- Note: Side effect: an audit entry `diet_plan.published` with the version and item count (no patient name). The patient's activity shows "Published a diet plan: version {version}".
- Note: Two publishes at once run one at a time: the second finds no draft and gets 404. No 409 `CONFLICT`.
- Note: Send an `Idempotency-Key`: a retry with the same key returns the first answer, not a 404.

### diet_plans.versions
- GET `portal.diet_plans.versions`; capability `food_log.view`
- Inputs: `patient` string (required)
- Returns: `Versions`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `food_log.view` scope. An unknown patient ID gets the same answer.
- Note: Every published version (Published and Replaced), newest first by `version`. Empty before the first publish. Drafts are not listed.
- Note: `live: true` marks the version the app shows today: the newest one whose `start_date` has come. At most one is live; none is when every version starts later.
- Note: A newer version can be listed above the live one while its start date is still ahead.
- Note: `published_at`: UTC ISO with milliseconds. `start_date`: clinic day `YYYY-MM-DD`.
- Note: No endpoint shows an old version's meals; only the newest published version is in `plan`.
- Note: `plan` returns the same list in `versions`, so call this only to refresh the list.

### diet_plans.card
- GET `portal.diet_plans.card`; capability `food_log.view`
- Purpose: Patient Details > Diet plan card (Diet:1031): status, last published, 'Open plan' opens `plan`.
- Inputs: `patient` string (required)
- Returns: `Card`
- Error: `OUT_OF_SCOPE` 403: This patient isn't in your care. — The patient is outside the user's `food_log.view` scope. An unknown patient ID gets the same answer.
- Note: **A separate call, not part of `portal.patient.overview`.** The Overview has no diet plan card. Call `card` beside it on Patient Details (decision 0087 asks whether to fold it in later).
- Note: `status`: "Published" when a published version exists (even if its start date is still ahead), else "Draft" when a draft exists, else "Not set".
- Note: `has_draft`: a draft is waiting. It can be true with "Published" (a new version not yet published).
- Note: `version` and `last_published` are the newest published version's number and publish time (UTC ISO with milliseconds). Both `null` without one. That version may not be live yet; `versions` says which one is live.
- Note: It doesn't check the dietitian consult: a patient without one shows "Not set".
- Note: 'Open plan' opens `plan`.

## Appointments and call-backs

### scheduling.free_days
- GET `portal.scheduling.free_days`; capability `appointment.book`
- Purpose: The date strip of the Book and Book session dialogs (Booking FRD §4.4): the clinic's next `days` open days from `start` (today, or later; an earlier `start` is today), each with whether it has a free slot, and `next_day`, the first free day, to start on. Clinic rules: today is allowed, the app's li…
- Inputs: `clinic` string (required); `practitioner` string (required); `appointment_type` string (required); `mode` `"in_person"` \; `patient` string \; `start` string (date) \; `days` integer
- Returns: `FreeDays`
- Error: `OUT_OF_SCOPE` 403: This clinic isn't one of yours. — The clinic is not one the user reaches with `appointment.book`, or doesn't exist. No `fields`.
- Error: `VALIDATION_ERROR` 422: This practitioner doesn't see patients at this clinic. — The practitioner has no schedule at this clinic. `fields.practitioner`.
- Error: `VALIDATION_ERROR` 422: This appointment type doesn't exist. — `fields.appointment_type`.
- Error: `VALIDATION_ERROR` 422: Choose a day within a year. — `start` is more than 365 days after today. `fields.start`.
- Note: `days` lists the clinic's open days, from `start` (default today; an earlier `start` counts as today). A closed weekday and a clinic holiday are left out. A day with no free slot stays in with `free: false` (show it disabled). That includes the practitioner's own holiday or a day they have no schedule.
- Note: `days` (the input) counts open days, not calendar days. The search for open days stops 60 days after `start`, so a clinic open only a day or two a week can return fewer.
- Note: `next_day` is the first free day: in the strip if there is one, else the first free day after it, up to 89 days from today (the 90-day search). It is `null` when there is none. It is also `null` when `start` is beyond that range and the strip has no free day.
- Note: Clinic rules: today is allowed (only past times are excluded), and the app's booking limits don't apply.
- Note: Dates are clinic days (`YYYY-MM-DD`).
- Note: An inactive practitioner, a mode the practitioner or the appointment type doesn't offer, or an online request for a type that isn't allowed online gives every day `free: false`, not an error.
- Note: `patient` is optional. When it is given and in the user's `appointment.book` scope, times the patient's own visits take are not free. Any other value (unknown, out of scope, or a patient of another clinic booked by mobile) is ignored without an error. The answer is then as if no patient was sent, so `book` may still answer `SLOT_TAKEN`.

### scheduling.free_slots
- GET `portal.scheduling.free_slots`; capability `appointment.book`
- Purpose: The practitioner's schedule for one day (Booking FRD §4.4: taken, blocked and past times are disabled): each time with `free`. The length is the appointment type's. Same checks and the same free times as `book`, but for the patient's own visits at the same time, which count only when `patient` is g…
- Inputs: `clinic` string (required); `practitioner` string (required); `appointment_type` string (required); `mode` `"in_person"` \; `day` string (date) (required); `patient` string \
- Returns: `FreeSlots`
- Error: `OUT_OF_SCOPE` 403: This clinic isn't one of yours. — The clinic is not one the user reaches with `appointment.book`, or doesn't exist. No `fields`.
- Error: `VALIDATION_ERROR` 422: This practitioner doesn't see patients at this clinic. — The practitioner has no schedule at this clinic. `fields.practitioner`.
- Error: `VALIDATION_ERROR` 422: This appointment type doesn't exist. — `fields.appointment_type`.
- Note: `slots` is the practitioner's whole schedule at this clinic that day, earliest first, each with `free`. Taken, blocked (leave) and past times have `free: false`: show them disabled.
- Note: `slots` is `[]` on a day the clinic is closed or on holiday, on the practitioner's holiday, and when the practitioner, mode or type doesn't qualify (inactive practitioner, mode not offered).
- Note: `minutes` is the appointment type's length. The times step by that length through each schedule block.
- Note: `online` is true when the schedule allows video at that time. With `mode` `online`, only such times are listed at all.
- Note: `spots_left` is the number of places still free: 1 for most practitioners, more for one who takes several patients at a time. It is 0 when `free` is false.
- Note: `starts_at` is UTC ISO with milliseconds (`...Z`). Pass it to `portal.scheduling.book` exactly as received, `Z` included. A time without an offset is read as clinic time (India) and would be 5½ hours off. `day` is the clinic day asked for.
- Note: `patient`: as in `free_days`. It counts only for a patient in the user's scope; any other value is ignored.

## Packages

### packages.packages
- GET `portal.packages.packages`; capability `package.edit`
- Purpose: Packages with at least one of the user's clinics, inactive ones too, by name. No pages: a few dozen at most.
- Returns: `Packages`
- Note: The packages that have at least one of the user's clinics (`package.edit` scope: a Clinic Admin's own clinics, a Business Admin's all), inactive ones too. Sorted by name, case ignored. No paging and no filters.
- Note: `id` is the package's record ID (`FXP-00001` style). It never changes: a package is never renamed or deleted, only made inactive.
- Note: `clinics` holds only the user's own clinics of the package, in the order they were saved. `other_clinics` counts the rest; their names are never returned. A Business Admin always gets `other_clinics: 0`.
- Note: `can_edit` is true only when every clinic of the package is the user's. When it is false, `save_package` and `set_package_active` answer 403 `OUT_OF_SCOPE`; show the package read-only.
- Note: `services` hold only the services the package includes (a row with no sessions and no free trials is not stored), in the builder's order: endocrinologist, nutritionist, gym trainer. `label` is "Endocrinologist", "Nutritionist" or "Gym trainer". `sessions` is 0 to 50, `free_trials` 0 to 3.
- Note: `months` is the duration, 1 to 24. It runs from the start date set when the package is assigned to a patient (not built yet, B16). A package has no price.
- Note: `active: false` only stops new assignments (inferred from the module docstring; assigning isn't built yet).

### packages.package_options
- GET `portal.packages.package_options`; capability `package.edit`
- Purpose: What the builder offers: the user's clinics, each with the services it has staff for (admin FRD §7.3).
- Returns: `Options`
- Note: What the builder offers. Read it once when the builder opens.
- Note: `clinics`: the user's clinics in `package.edit` scope, sorted by clinic name. Empty when the user has none. - `services` of a clinic lists the services that have staff at that clinic now: an active, enabled care-team member of the clinic who still holds the role (Endocrinologist; Dietitian for "nutritionist"; Gym Trainer for "gym_trainer"). Only these servi…
- Note: `services`: all three services in the builder's order, each with its `label`. `sessions` and `free_trials` are always 0 here (placeholders for the form).
- Note: The limits, to show in the form: `max_name` 60 (characters, after spaces are tidied), `months` `[1, 24]` (the lowest and the highest), `max_sessions` 50, `max_free_trials` 3.
- Note: Read only. No audit entry. Example (built from the code): ```json {"clinics": [{"id": "T1234", "name": "Fixobese Surat", "is_live": true, "services": ["endocrinologist", "nutritionist"]}], "services": [{"service": "endocrinologist", "label": "Endocrinologist", "sessions": 0, "free_trials": 0}, {"service": "nutritionist", "label": "Nutritionist", "sessions":…

### packages.save_package
- POST `portal.packages.save_package`; capability `package.edit`
- Purpose: Adds a package when `id` is empty; otherwise saves the one the list showed (`modified`, always: a package changed since is a CONFLICT). The clinics are the whole list. A Clinic Admin can change a package only when all its clinics, before and after, are theirs. Rows with no sessions and no free tria…
- Returns: `Package`
- Error: `VALIDATION_ERROR` 422: Missing or invalid: `{names}` — Input checks: a field missing, an unknown field (a price, for one: "Extra inputs are not permitted"), `clinics` empty or over 200, more tha…
- Error: `OUT_OF_SCOPE` 403: Choose only clinics you manage. — A clinic in `clinics` isn't in the user's scope. Also an unknown clinic ID, or one in other letter case (IDs are compared exactly). Checked…
- Error: `OUT_OF_SCOPE` 403: Choose only clinics you manage. — Edit only: the package `id` doesn't exist, or has none of the user's clinics (the same answer, so IDs can't be probed).
- Error: `VALIDATION_ERROR` 422: Send the record's modified value from the list. — Edit only: `modified` is missing or carries a time zone. `fields.modified`.
- Error: `CONFLICT` 409: This was changed by someone else. Please reload and try again. — Edit only: the package changed since the `modified` that was sent. No `fields`.
- Error: `OUT_OF_SCOPE` 403: This package is also for clinics you don't manage, so only a Business Admin can change it. — Edit only: the stored package has a clinic outside the user's scope (`can_edit: false`).
- Error: `VALIDATION_ERROR` 422: Enter a package name. — `package_name` is empty or only spaces. `fields.package_name`.
- Error: `VALIDATION_ERROR` 422: The name can have at most 60 characters. — Over 60 characters after spaces are tidied. `fields.package_name`.
- Error: `VALIDATION_ERROR` 422: A package with this name already exists. — Another package has this name, case ignored (the database's key; also when two saves of one name run at once). `fields.package_name`.
- Error: `VALIDATION_ERROR` 422: The duration is a whole number of months, 1 to 24. — `months` outside 1 to 24. `fields.months`.
- Error: `VALIDATION_ERROR` 422: A clinic is chosen twice. — The same clinic twice in `clinics`. `fields.clinics`.
- Error: `VALIDATION_ERROR` 422: {Service} is listed twice. — Two rows for one service; {Service} is its label, e.g. "Nutritionist is listed twice." `fields.services`.
- Error: `VALIDATION_ERROR` 422: Add at least one service with a session or a free trial. — No row is left once rows with 0 sessions and 0 free trials are dropped (also for `services: []`). `fields.services`.
- Error: `VALIDATION_ERROR` 422: {Service} can be added only when {Group} staff work at {clinic}. — A service is new at a clinic (a new package, a service added, or a clinic added) and the clinic has no staff for it now. {Service} is the l…
- Note: No `id` (left out or `null`) adds a package; it starts active unless `active: false` is sent. With `id`, it replaces the package: name, months, the whole `clinics` list and the whole `services` list. `modified` from the list is then required. `active` left out or `null` keeps the package's state.
- Note: Spaces in the name are tidied (runs of spaces become one). `sessions` and `free_trials` default to 0. A row with both 0 is dropped, so send all three rows of the builder as they are.
- Note: A Clinic Admin can change a package only when all its clinics, before and after, are theirs.
- Note: The staff check looks only at service and clinic pairs new in this save. A clinic that later loses its last trainer doesn't block other changes to a package that already has the gym trainer there.
- Note: Changing a package changes it for every clinic that has it. Patients who already have it are not touched (assigning isn't built yet).
- Note: The answer is the saved package, as in `packages`, with the new `modified`.
- Note: Audited: `package.created` or `package.updated`, with the clinics and, for an update, the values before and after. Not on the patient timeline. No notification.

### packages.set_package_active
- POST `portal.packages.set_package_active`; capability `package.edit`
- Purpose: The Active switch of the list. Always allowed to a user who may change the package; never checks staff.
- Returns: `Package`
- Error: `VALIDATION_ERROR` 422: Missing or invalid: `{names}` — `id` or `active` missing or invalid, or an unknown field. `fields` holds each one's text.
- Error: `OUT_OF_SCOPE` 403: Choose only clinics you manage. — The package doesn't exist, or has none of the user's clinics.
- Error: `VALIDATION_ERROR` 422: Send the record's modified value from the list. — `modified` is missing or carries a time zone. The spec shows it as optional, but it is required. `fields.modified`.
- Error: `CONFLICT` 409: This was changed by someone else. Please reload and try again. — The package changed since the `modified` that was sent. No `fields`.
- Error: `OUT_OF_SCOPE` 403: This package is also for clinics you don't manage, so only a Business Admin can change it. — The package has a clinic outside the user's scope (`can_edit: false`).
- Note: The Active switch of the list. It never checks staff, so a package can always be switched off (or back on).
- Note: Sending the state the package already has writes nothing and adds no audit entry; the answer is still 200 with the package (and the same `modified`). The `modified` check still runs first.
- Note: Otherwise the package is saved with the new state and the answer carries the new `modified`.
- Note: Making a package inactive only stops new assignments; patients who have it keep it.
- Note: Audited: `package.activated` or `package.deactivated`, with the clinics. Not on the patient timeline. No notification.
- Note: No `Idempotency-Key`; a retry with the old `modified` after a lost answer gets 409: reload the list.
