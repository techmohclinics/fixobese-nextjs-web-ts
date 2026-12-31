# ERP portal endpoints (guide lines 840 to end)

Base: `/api/method/fixobese.api.v1.` + suffix. Auth: Bearer token. Success: `{"data": ...}`. Shared errors on every endpoint (401 SESSION_EXPIRED/UNAUTHENTICATED, 403 FORBIDDEN/OUT_OF_SCOPE, 405, 422 VALIDATION_ERROR (not on no-input GETs), 500, 503 PROVIDER_UNAVAILABLE/SERVICE_UNAVAILABLE) are not repeated; only endpoint-specific codes are listed. "Rate limit: none stated" means the guide gives none for that endpoint.

## Cross-cutting facts

- Three pagination styles. (a) `page` + `page_size` with `total` (patients, records). `page_size` there is an enum 20/100/500/2500, default 20. (b) `page` + `page_size` 1..100 (default 25) in scheduling lists; `callbacks_list` has NO `total`, so page until a short page. (c) Cursor/time-based for notifications (`since`/`before`/`cursor`, `limit` 1..100).
- Masters lists (document types, medications, dosage forms, dosages, durations, lab tests, diet templates) return everything: no paging, no search. Filter in the browser.
- Master edits use optimistic concurrency: send `id` + `modified` exactly as listed (no time zone) to edit or delete. No `id` means add. Stale `modified` gives 409 CONFLICT. Missing/zoned `modified` gives 422 `fields.modified`. Deletes of records in use give 422 (no `fields`). Assessment save uses `expected_modified` the same way, and privacy publish uses `current` as its token.
- Edits to masters replace all fields: an omitted optional field is cleared.
- File upload flow (staff documents): `files.init_upload` -> PUT raw bytes to `upload_url` with exactly the returned `headers`, NO Authorization header, within 300 s -> `files.complete` with `ticket` within 3600 s -> `files.get_url` (or `records.view`/`download`) for a 300 s signed link. Prescription attachment: `prescriptions.attachment_upload` gives the same shape, and its `ticket` is passed as `attachment` to `prescriptions.issue`. Do not decode the ticket. Never store or log signed URLs; request a fresh one each time.
- Signed links are served as `Content-Disposition: attachment` under the storage key name, not `file_name`. To preview inline or save under `file_name`, fetch the URL and use the blob.
- Scope is per capability and per patient/clinic. Out-of-scope and unknown IDs give the same 403 `OUT_OF_SCOPE` (no 404 leak). Overview cards the role may not see come back as `null` (not absent); a visible but empty card is empty, never `null`. Render only non-null cards.
- All timestamps are UTC ISO with ms (`...Z`). Lab/body month keys, dates and "today" are site time (Asia/Kolkata). `starts_at` input without an offset is treated as site time.
- Mutating scheduling/callback/prescription/patient-create endpoints take an optional `Idempotency-Key` header. `mobile` lookups (book, book_counselling, create) share an hourly lookup limit.
- Domain error codes beyond the shared ones: SLOT_TAKEN, NO_NUTRITIONIST, VISIT_NOT_OPEN, VISIT_NOT_STARTED, OUTCOME_RECORDED, NOT_ONLINE, NO_MEETING_LINK, CALLBACK_NOT_OPEN (all 409), NOT_FOUND (404), RATE_LIMITED (429). Field errors come in `fields` keyed by input name (prescription rows use `lines.<i>.<field>` for rule errors but `rows.<i>.<field>` for input-validation errors).
- Features not built: patient `flag` is always null, `series_label`/`trial`/`uses` always null, `keep_plan: false` stores but does nothing, no slot-availability endpoint (user picks the time, SLOT_TAKEN on clash), no lab-value endpoint (use assessment save/overview).
- Privacy publish makes every app patient re-accept (app endpoints answer 403 `CONSENT_REQUIRED`); not a portal concern.

---

## Notifications

### notifications.list
- GET `portal.notifications.list`
- Capability: any signed-in staff
- Rate limit: none stated
- Inputs: `since` (datetime|null), `before` (datetime|null), `limit` 1..100 default 30
- Paging: send last `cursor` as `since` to poll (server looks back 60 s, dedupe by `id`). Older: send oldest `created` as `before`; that row is returned again, so use limit >= 2 and stop when no new id. Both given = rows between.
- Response: `cursor`, `has_more`, `unread_count` (all unread, not just page; use for bell), `notifications[]` {`id`, `title`, `description`, `link`, `read`, `created`}
- Idempotency-Key: n/a (GET)
- Errors: none of its own (422 on bad limit/dates). Polling does not keep an idle session alive.

### notifications.mark_read
- POST `portal.notifications.mark_read`
- Capability: any signed-in staff
- Rate limit: none stated
- Inputs: `ids` string[] (required, 1..100)
- Response: `unread_count`
- Idempotency-Key: not mentioned (naturally idempotent: unknown/others'/already-read ids are silently ignored)
- Errors: none. Counts as session activity. "Mark all" = send unread ids 100 at a time.

---

## Patients

### patient.patients
- GET `portal.patient.patients`
- Capability: `patient.view` (Business Admin, Clinic Admin, Endocrinologist, Dietitian, Gym Trainer)
- Rate limit: none stated
- Inputs: `chip` all|pending|complete|active|inactive|flagged (default all), `search` (max 140; contains on id or name), `page` 1..100000, `page_size` 20|100|500|2500
- Response: `chip`, `page`, `page_size`, `total`, `pending` (for "N patients still pending", ignores chip/search), `rows[]` {`id` FXO-NNNN, `full_name`, `onboarding` {`status` Awaiting patient|Pending clinic|Onboarding complete, `sections_done` 0-5}, `score` {percent, band}|null, `is_active`, `next_visit` {starts_at, mode}|null, `flag` always null}
- Idempotency-Key: n/a
- Errors: 422 bad `page_size`/chip/page/search. `flagged` chip always empty. Sorted last-modified first. Empty scope gives empty list, not an error. No-match text is a client constant ("No patients match these filters.").

### patient.overview
- GET `portal.patient.overview`
- Capability: `patient.view`; each card has its own capability
- Rate limit: none stated
- Inputs: `patient` (required, 1..140)
- Response: `header` {id, full_name, sex|null, age|null, clinic {id,name}|null, is_active, onboarding}; `care_team` (needs `care_team.view`) object with keys Counsellor, Endocrinologist, Dietitian, Gym Trainer each [{staff,name}]; `upcoming_visits` (`appointment.view`) [{appointment, starts_at, minutes, consultant_role, practitioner_name, mode, clinic}]; `assessment` (`assessment.view_result`) {status, sections_done, submitted_at, completed_at, score, band, domains[{number,label,points,max,percent}]|null}; `values` (`lab_value.view`) {months[3 x YYYY-MM], labs[{lab_test,label,unit,normal_range,values{month:number|null}}], body[body_fat, muscle_mass {type,label,unit,values,latest {value,measured_on,source}|null}]}; `records` (`document.view`) 5 newest in Records row shape
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403 (audited). Cards that are null must not be drawn.

### patient.clinics
- GET `portal.patient.clinics`
- Capability: `patient.create` (Business Admin, Clinic Admin)
- Rate limit: none stated
- Inputs: none
- Response: `clinics[]` {`id`, `code`|null, `name`, `is_live`}; sorted by name; includes non-live
- Idempotency-Key: n/a
- Errors: none (empty list if no clinic reachable)

### patient.create
- POST `portal.patient.create`
- Capability: `patient.create` (Business Admin, Clinic Admin)
- Rate limit: 60/h; plus 30 other-clinic mobile lookups/h/user
- Inputs required: `clinic`, `first_name` (1..50), `last_name` (1..50), `date_of_birth` (YYYY-MM-DD, age >= 18, not future), `gender` Male|Female, `mobile` (10-digit Indian), `whatsapp` (bool). Optional: `middle_name`, `email`, `alternate_phone` (max 20), `uid`, `blood_group` (A+..O-), `report_preference` App|Email|Print, `activity_level`, `occupation`, `referred_by`, `send_app_link` (default false), free-text `allergy_history`/`family_history`/`medical_history`/`medication`/`notes`/`surgical_history` (max 5000; must put a space after "<")
- Response: `id`, `full_name`, `clinic`, `mobile`, `is_active`, `joined_via`, `onboarding_status`, `app_link_requested`
- Idempotency-Key: yes (retry returns first result, sends no second link)
- Errors: VALIDATION_ERROR with `fields.send_app_link` (whatsapp false, or app link not configured); `fields.mobile` (duplicate; or belongs to other clinic's patient: staff can book via mobile); `fields.uid` duplicate; `fields.clinic`; OUT_OF_SCOPE 403 clinic not yours; RATE_LIMITED 429; CONFLICT/IDEMPOTENCY_KEY_REUSED/REQUEST_IN_PROGRESS 409. `whatsapp:false` means "not asked", not "no".

### patient.set_active
- POST `portal.patient.set_active`
- Capability: `patient.set_active` (Business Admin, Clinic Admin)
- Rate limit: none stated
- Inputs: `patient` (required), `active` (bool, required)
- Response: `id` (stored name; may differ in case), `is_active`
- Idempotency-Key: not mentioned (same state = no-op, no audit)
- Errors: OUT_OF_SCOPE 403. A change moves the patient to the top of the list; refetch.

### patient.app_account
- GET `portal.patient.app_account`
- Capability: `app_account.manage` (Business Admin, Clinic Admin)
- Rate limit: none stated
- Inputs: `patient` (required)
- Response: `id`, `status` signed_up|invited|no_app_account, `joined` app|clinic_then_app|clinic_link_sent|clinic|null, `mobile`, `whatsapp` bool|null, `reminders` Allowed|Not now|null, `signed_up_at`, `last_active_at`, `app_link_sent_at` (only when invited), `can_send_link`, `consent` {accepted_at, notice, version}|null
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403

### patient.accepted_consent
- GET `portal.patient.accepted_consent`
- Capability: `app_account.manage`
- Rate limit: none stated
- Inputs: `patient` (required)
- Response: `accepted_at`, `notice` (object, same shape as app privacy notice: version, summary, sections etc.)
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403; NOT_FOUND 404 (patient has not accepted the notice)

### patient.send_app_link
- POST `portal.patient.send_app_link`
- Capability: `app_account.manage`
- Rate limit: 3 links per patient per 24 h (including the one at creation); 429 with `details.retry_in`
- Inputs: `patient` (required), `patient_agreed` (bool, default false; staff ticks that a never-asked patient agreed to WhatsApp)
- Response: updated App account card (same as `app_account`)
- Idempotency-Key: yes
- Errors: OUT_OF_SCOPE 403; CONFLICT 409 (already uses app); VALIDATION_ERROR `fields.patient_agreed` (patient said no in app / never asked and not ticked); `fields.patient` (app link not set up); RATE_LIMITED 429. Checks run in that order.

---

## OASIS assessment

### assessment.questions
- GET `portal.assessment.questions`
- Capability: `assessment.view` (Business Admin, Clinic Admin, Endocrinologist, Dietitian)
- Rate limit: none stated
- Inputs: none
- Response: `version`, `sections[]` {`number`, `name`, `domain`, `questions[]` {code, label, kind number|single|multiple|rating, options[{code,label}], unit, units[], low, high, female_only[option codes]}, `labs[]` {code, label|null, unit, normal_range, active}}. Section 7 has only `labs`, sections 1-6 only questions.
- Idempotency-Key: n/a
- Errors: none. Lab with `label: null` is not set up (save refuses). `active:false` lab accepts no new value (only clearing). `female_only` options (PCOS) only for Female.

### assessment.get
- GET `portal.assessment.get`
- Capability: `assessment.view`
- Rate limit: none stated
- Inputs: `patient` (required)
- Response: `patient`, `patient_name`, `sex`, `status`, `sections_done`, `submitted_at`, `completed_at`, `answers{code:any}`, `answers_modified` (opaque token for save; null until first change), `badges{"1".."6": {at, by_name, source Patient|Clinic}|null}`, `complete{section:bool}`, `derived` {bmi, homa_ir, smi, waist_to_height}, `labs{code:{value, measured_on}|null}`, `score` {percent, points, max, band, provisional, version, wellbeing_note, main_areas[int], flags[{code,label}], domains[{number,name,label,points,max,percent}]}|null
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403. Score null until sections 1-5 complete or gender not M/F.

### assessment.save
- POST `portal.assessment.save`
- Capability: `assessment.edit` (Business Admin, Clinic Admin); `labs` also needs `lab_value.record`; `sex` also needs `patient.edit_demographics`
- Rate limit: none stated
- Inputs: `patient` (required), `expected_modified` (token from last get/save, verbatim or null), `answers` {code: value} (null clears; sections 1-6), `labs` {code: number|null}, `labs_measured_on` (date, default today), `sex` Male|Female|null. Unknown top-level keys rejected. Number answers may be unit objects.
- Response: full record like `get` plus `changed_sections[]` (empty = "No changes to save")
- Idempotency-Key: not mentioned (uses `expected_modified` instead)
- Errors: CONFLICT 409 (token mismatch; reload and redo; wins over field errors); FORBIDDEN 403 (labs/sex without capability); OUT_OF_SCOPE 403; VALIDATION_ERROR 422 naming every bad field at once: unknown question, "Choose one of the options.", "Enter a number from {low} to {high} {unit}.", lab messages, `labs_measured_on` (future / before birth / "This day's value can't be changed here."). All-or-nothing.

---

## Records and files

### records.documents
- GET `portal.records.documents`
- Capability: `document.view` (Business Admin, Clinic Admin, Endocrinologist, Dietitian)
- Rate limit: none stated
- Inputs: `patient` (required), `category` Prescriptions|Reports, `format` Document|Image, `uploaded_by` clinic|patient, `search` (name/type contains, cut at 140), `date_from`, `date_to` (clinic-time days, inclusive), `page`, `page_size` 20|100|500|2500
- Response: `documents[]` {id, name, format, category, document_type, source app|clinic|system, uploaded_by, uploaded_at, note, size, pages (null), seen {by,at}|null, new}; `total`, `page`, `page_size`, `tiles` {new_from_patient, prescriptions, reports} (ignore filters)
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403; VALIDATION_ERROR `fields.date_to` (from after to). Does not mark seen.

### records.view
- POST `portal.records.view`
- Capability: `document.view`
- Rate limit: none stated
- Inputs: `document` (required)
- Response: `document` (row), `file_name`, `url` (signed), `url_expires_in` 300
- Idempotency-Key: not mentioned
- Errors: NOT_FOUND 404; OUT_OF_SCOPE 403. First open of a patient (app) upload marks it seen (`seen`, `new:false`). Audited.

### records.download
- POST `portal.records.download`
- Capability: `document.view`
- Rate limit: none stated
- Inputs: `document` (required)
- Response: same as `view` (`file_name` = doc name + extension)
- Idempotency-Key: not mentioned
- Errors: NOT_FOUND 404; OUT_OF_SCOPE 403. Does not mark seen; audited as download.

### files.init_upload
- POST `files.init_upload` (note: no `portal.` prefix)
- Capability: `document.upload` (Business Admin, Clinic Admin only)
- Rate limit: none stated
- Inputs: `patient` (required), `file_name` (required, 1..140), `size` bytes (required), `category` Prescriptions|Reports (required in practice though typed optional, max 40), `doc_type` (optional; defaults to category's first active type)
- Response: `upload_url`, `upload_expires_in` 300, `method` "PUT", `headers` {Content-Type} (send exactly), `ticket`, `ticket_expires_in` 3600
- Idempotency-Key: not mentioned
- Errors: OUT_OF_SCOPE 403; VALIDATION_ERROR `fields.category` / `doc_type` / `file_name` (only allowed formats, default PDF/JPG/PNG/HEIC) / `size` (empty, or over limit, default 10 MB, admin 1-25 MB)

### files.complete
- POST `files.complete`
- Capability: `document.upload`
- Rate limit: none stated
- Inputs: `ticket` (required)
- Response: `file` (File id), `file_name`, `size` (measured), `document` (FX Patient Document id; source "clinic")
- Idempotency-Key: not needed (same ticket returns same result, even in parallel)
- Errors: VALIDATION_ERROR "Upload failed. Please try again." (bad/old ticket, nothing uploaded, wrong type/size; object deleted, restart at init); `fields.file_name`/`doc_type`/`size`; OUT_OF_SCOPE 403; PROVIDER_UNAVAILABLE 503 (retry OK). After format/size/content 422 start over.

### files.get_url
- POST `files.get_url`
- Capability: `document.view`
- Rate limit: none stated
- Inputs: `file` (File id, required)
- Response: `url`, `url_expires_in` 300
- Idempotency-Key: n/a (POST read; each call audited `file.viewed`)
- Errors: NOT_FOUND 404; OUT_OF_SCOPE 403

### records_masters.document_types
- GET `portal.records_masters.document_types`
- Capability: `masters.document_types` (Business Admin)
- Rate limit: none stated
- Inputs: none (no paging/search)
- Response: `count`, `document_types[]` {id, document_type, category, active, visible_to_patient, who_can_upload, in_use, modified, updated}; Prescriptions first then Reports
- Idempotency-Key: n/a
- Errors: none. No delete endpoint: deactivate instead.

### records_masters.save_document_type
- POST `portal.records_masters.save_document_type`
- Capability: `masters.document_types`
- Rate limit: none stated
- Inputs: `category` Prescriptions|Reports (required), `document_type` (required, 1..140, max 60 after tidy), `id`+`modified` (edit), `active` (default true), `visible_to_patient` (default true), `who_can_upload` "Patient and clinic"|"Clinic only" (default Patient and clinic)
- Response: the DocumentType row
- Idempotency-Key: not mentioned
- Errors: 422 (name > 60; cannot rename incl. case change; duplicate name; category change when `in_use`; hidden but patient-uploadable; hiding a type patients uploaded; `fields.modified` missing/zoned); NOT_FOUND 404; CONFLICT 409. Only first broken rule returned.

### records_masters.upload_settings
- GET `portal.records_masters.upload_settings`
- Capability: `masters.document_types`
- Rate limit: none stated
- Inputs: none
- Response: `allow_pdf`, `allow_jpg` (also .jpeg), `allow_png`, `allow_heic`, `keep_archived_copy`, `max_file_size_mb`, `modified` (null before first save)
- Idempotency-Key: n/a
- Errors: none

### records_masters.save_upload_settings
- POST `portal.records_masters.save_upload_settings`
- Capability: `masters.document_types`
- Rate limit: none stated
- Inputs: all of `allow_pdf/jpg/png/heic`, `keep_archived_copy`, `max_file_size_mb` (integer 1..25) required; `modified` (null only if get returned null)
- Response: settings as saved with new `modified`
- Idempotency-Key: not mentioned
- Errors: 422 `fields.max_file_size_mb` (1..25, checked first), `fields.allow_pdf` (all formats off), `fields.modified` (zoned); CONFLICT 409 (stale modified or concurrent save)

---

## Appointments and call-backs

### scheduling.appointments
- GET `portal.scheduling.appointments`
- Capability: `appointment.view` (Business Admin, Clinic Admin, Endocrinologist, Dietitian). Front desk (`appointment.book`) sees all of own clinics; others see own-scope patients.
- Rate limit: none stated
- Inputs: `tab` upcoming|today|past|cancelled (default upcoming), `service` all|endocrinologist|nutritionist|gym_trainer|counselling (default all), `clinic` (filter only), `page`, `page_size` 1..100 default 25
- Response: `tab`, `counts` {upcoming,today,past,cancelled}, `needing_outcome` (Past-tab banner), `page`, `page_size`, `total`, `rows[]` Visit row: appointment, patient {id,name}, service, practitioner {id,name,role,service}, starts_at, minutes, attend {mode, clinic{id,name}, link {url,provider}|null (url null unless front desk of clinic or own practitioner)}, booked_by Clinic|App, status Booked|Moved|Awaiting Outcome|Completed|Didn't Attend|Cancelled, patient_can_change {state until|change_only|closed|clinic_only, until, can_change, can_cancel}|null, series_label null, trial null, same_visit {appointment, practitioner, starts_at}|null
- Idempotency-Key: n/a
- Errors: VALIDATION_ERROR `fields.service`="unknown". Unreachable `clinic` just returns no rows.

### scheduling.day_view
- GET `portal.scheduling.day_view`
- Capability: `appointment.book` (Business Admin, Clinic Admin)
- Rate limit: none stated
- Inputs: `clinic` (required if user reaches 0 or several clinics), `day` (date; any date accepted)
- Response: `clinic`, `days[]` (next up to 6 open days), `day`, `columns[]` {practitioner {id,name,role,service}, visits[] {appointment, starts_at, minutes, patient {id,name}, mode, status (never Cancelled), link_pending}}
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403 (clinic); VALIDATION_ERROR `fields.clinic`="required"

### scheduling.appointment
- GET `portal.scheduling.appointment`
- Capability: `appointment.view` (same visibility rule as list)
- Rate limit: none stated
- Inputs: `appointment` (required)
- Response: Visit row + `patient.mobile` (+91...), `ends_at`, `history[]` {at, by, through portal|app|desk, action Booked|Moved|Cancelled|Completed|Didn't Attend|Changed, from_status, to_status, from_time, to_time}, `uses` null, `cancelled` {by Clinic|App, reason|null}|null
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403 (missing, outside scope, or non-Fixobese visit)

### scheduling.consultations
- GET `portal.scheduling.consultations`
- Capability: `consultation.mark_attended` (Endocrinologist, Dietitian)
- Rate limit: none stated
- Inputs: `page`, `page_size` 1..100 default 25 (apply to `upcoming` only)
- Response: `today` {count, rows, empty} (all today's, unpaged), `upcoming` {count, page, page_size, rows, empty}; row: appointment, starts_at, minutes, patient {id,name}, service, series_label null, clinic {id,name}, mode, link {url:null, provider}|null (URL only via `join`), link_pending, status Attended|Due now|Booked|Moved|Awaiting Outcome|Didn't Attend, can_mark_attended
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403 (no active staff record with practitioner)

### scheduling.book
- POST `portal.scheduling.book`
- Capability: `appointment.book` (Business Admin, Clinic Admin)
- Rate limit: 30 `mobile` lookups/h (429 RATE_LIMITED, `details.retry_in`)
- Inputs required: `patient`, `clinic`, `practitioner`, `appointment_type`, `mode` in_person|online, `starts_at` (datetime; no offset = site time). Optional: `mobile` (full number, for another clinic's patient), `nutritionist_type` (appointment type; books paired nutritionist right after an endocrinologist)
- Response: `appointment`, `patient`, `practitioner`, `clinic`, `starts_at`, `minutes`, `mode`, `status` Booked, `booked_by` Clinic, `paired` (same shape)|null
- Idempotency-Key: yes
- Errors: OUT_OF_SCOPE 403 (clinic / patient); SLOT_TAKEN 409 (any reason slot not free, incl. unknown practitioner); NO_NUTRITIONIST 409 (nothing booked); VALIDATION_ERROR 422 (`fields.nutritionist_type`: practitioner not endocrinologist / no such type); CONFLICT 409 (deadlock, retry); RATE_LIMITED 429

### scheduling.book_counselling
- POST `portal.scheduling.book_counselling`
- Capability: `callback.work` (+ `appointment.book` clinic scope)
- Rate limit: 30 `mobile` lookups/h
- Inputs required: `callback_id`, `appointment_type`, `practitioner` (a counsellor), `mode`, `starts_at`. Optional: `patient` (needed if request has no patient), `mobile` (other-clinic patient)
- Response: Callback request object with `status` "Session booked", `patient`, `booked_visit`, `calls`, plus `visit` (book shape, paired null)
- Idempotency-Key: yes
- Errors: OUT_OF_SCOPE 403 (request/clinic/patient); VALIDATION_ERROR (`fields.patient`: belongs to another patient / "Add the patient first."; `fields.practitioner` not counsellor; `fields.appointment_type` not Clinic-only type); CALLBACK_NOT_OPEN 409 (`details.status`); SLOT_TAKEN 409; CONFLICT 409; RATE_LIMITED 429. Patient's other open requests also become Session booked.

### scheduling.after_counselling
- GET `portal.scheduling.after_counselling`
- Capability: `callback.work` (also needs `appointment.book`, else 403 FORBIDDEN)
- Rate limit: none stated
- Inputs: `clinic`, `page`, `page_size` 1..100 default 25
- Response: `items[]` {patient, name, clinic, session_at, appointments_booked}, `total`, `page`, `page_size`; newest session first
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403 (clinic)

### scheduling.nutritionist_after
- GET `portal.scheduling.nutritionist_after`
- Capability: `appointment.book`
- Rate limit: none stated
- Inputs required: `clinic`, `practitioner`, `appointment_type`, `mode`, `starts_at`, `nutritionist_type`
- Response: `nutritionist` {id,name}|null, `starts_at`|null. Preview only; `book` may choose differently.
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403 (clinic); VALIDATION_ERROR `fields.nutritionist_type` (not endocrinologist / no such type)

### scheduling.move
- POST `portal.scheduling.move`
- Capability: `appointment.book`
- Rate limit: none stated
- Inputs: `appointment`, `starts_at` (both required). Same doctor, mode, type.
- Response: `appointment`, `status` Moved, `starts_at`, `was_at`, `by` Clinic, `reason` null, `paired` (nutritionist half moved; or old one Cancelled)|null, `rebooked` (new nutritionist appt)|null
- Idempotency-Key: yes (without it a retry gets 422 "same time")
- Errors: OUT_OF_SCOPE 403; VISIT_NOT_OPEN 409; VALIDATION_ERROR `fields.starts_at` (same time); SLOT_TAKEN 409; NO_NUTRITIONIST 409; CONFLICT 409. Cannot move only the nutritionist half.

### scheduling.cancel
- POST `portal.scheduling.cancel`
- Capability: `appointment.book`
- Rate limit: none stated
- Inputs: `appointment` (required), `reason` optional enum: Something came up | I want a different time | I no longer need it | Any other reason | Doctor unavailable | Clinic closed that day
- Response: as `move` with status Cancelled, `starts_at`=`was_at`, `reason`, `paired`, `rebooked` null
- Idempotency-Key: yes
- Errors: OUT_OF_SCOPE 403; VISIT_NOT_OPEN 409 (also on repeat cancel); CONFLICT 409. Cancelling nutritionist half leaves doctor's.

### scheduling.mark_attended
- POST `portal.scheduling.mark_attended`
- Capability: `consultation.mark_attended` (Endocrinologist, Dietitian); own visits only
- Rate limit: none stated
- Inputs: `appointment` (required)
- Response: `appointment`, `status` Completed, `was` Booked|Moved, `starts_at`, `by` "practitioner"
- Idempotency-Key: yes
- Errors: OUT_OF_SCOPE 403; VISIT_NOT_OPEN 409 (cancelled); OUTCOME_RECORDED 409 (`details.current`); VISIT_NOT_STARTED 409; CONFLICT 409. Not undoable by the doctor.

### scheduling.record_outcome
- POST `portal.scheduling.record_outcome`
- Capability: `appointment.book`
- Rate limit: none stated
- Inputs: `appointment`, `outcome` Completed|Didn't Attend (required), `replaces` (the outcome currently shown, to correct)
- Response: as `mark_attended` with `by` "desk", `was` previous status/outcome
- Idempotency-Key: yes
- Errors: OUT_OF_SCOPE 403; VALIDATION_ERROR `fields.outcome` (replaces == outcome); VISIT_NOT_OPEN 409; OUTCOME_RECORDED 409 (`details.current`, replaces mismatch); VISIT_NOT_STARTED 409; CONFLICT 409. No notification.

### scheduling.set_meeting_link
- POST `portal.scheduling.set_meeting_link`
- Capability: `appointment.book`
- Rate limit: none stated
- Inputs: `appointment` (required), `link` (required key; string or null to remove). Only https meet.google.com / zoom.us, max 500 chars; Zoom must be join link `/j/...`
- Response: `appointment`, `provider` google_meet|zoom|null, `changed` (false if same link). Never returns the link.
- Idempotency-Key: yes
- Errors: VALIDATION_ERROR `fields.link` (many messages: blank, too long, chars, not https, wrong host, Meet/Zoom path wrong, host start link, bad pwd); OUT_OF_SCOPE 403; NOT_ONLINE 409; VISIT_NOT_OPEN 409 (cancelled/over, >60 min past end); CONFLICT 409

### scheduling.join
- POST `portal.scheduling.join`
- Capability: `consultation.mark_attended` (own online visits)
- Rate limit: none stated
- Inputs: `appointment` (required)
- Response: `appointment`, `url` (the meeting link), `provider`
- Idempotency-Key: no (not idempotent; each call audited `visit.joined`)
- Errors: OUT_OF_SCOPE 403; NO_MEETING_LINK 409 (in person / no link / cancelled / over)

### scheduling.callbacks_list
- GET `portal.scheduling.callbacks_list`
- Capability: `callback.work` (Business Admin, Clinic Admin)
- Rate limit: none stated
- Inputs: `status` New|Called|Call later|Not reachable|Session booked|Closed, `clinic`, `page`, `page_size` 1..100 default 25
- Response: `items[]` Callback {id FXCB-#####, patient|null, name, mobile, clinic, help_with, best_time, note, source App call-back|WhatsApp|Phone call, status, booked_visit, calls, received_at, last_sent_at}, `new` (count of New, ignores status filter), `page`, `page_size`. No `total`.
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403 (clinic)

### scheduling.callback_details
- GET `portal.scheduling.callback_details`
- Capability: `callback.work`
- Rate limit: none stated
- Inputs: `callback_id` (required)
- Response: Callback + `call_log[]` {called_at, called_by (staff email, not display name), outcome, note}
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403 (missing or other clinic)

### scheduling.add_callback
- POST `portal.scheduling.add_callback`
- Capability: `callback.work`
- Rate limit: none stated
- Inputs required: `clinic`, `person_name` (<=50, letters/space/./-/'), `mobile` (10-digit Indian), `source` WhatsApp|Phone call. Optional: `help_with` (Weight loss | Diabetes / metabolic | PCOS / hormones | Not sure yet), `best_time` Morning|Afternoon|Evening, `note` (<=300)
- Response: Callback (patient null, status New, calls 0)
- Idempotency-Key: yes
- Errors: OUT_OF_SCOPE 403; VALIDATION_ERROR `fields.person_name`/`mobile`/`note`; CONFLICT 409 (retry safe)

### scheduling.log_call
- POST `portal.scheduling.log_call`
- Capability: `callback.work`
- Rate limit: none stated
- Inputs: `callback_id`, `outcome` ("Reached — booking the session" | "No answer — try again" | "Asked to call later" | "Not interested"; em dash U+2014) required; `note` (<=300)
- Response: Callback with new status (Called / Not reachable / Call later / Closed) + `call_log`
- Idempotency-Key: yes
- Errors: VALIDATION_ERROR `fields.note`; OUT_OF_SCOPE 403; CALLBACK_NOT_OPEN 409 (`details.status`); CONFLICT 409

---

## Prescriptions and medicines

### prescriptions.issue
- POST `portal.prescriptions.issue`
- Capability: `prescription.issue` (Endocrinologist) and linked enabled Healthcare Practitioner
- Rate limit: none stated
- Inputs: `patient` (required), `rows[]` (required, max 30) each {medication, dosage_form (defaults from medication), strength (label e.g. "0.5 mg"), dosage, duration, when_to_take (After food|Before food|With food|Empty stomach|At bedtime|Any time), weekly_day (Mon..Sun, weekly dosage), instructions (<=200 by rule, input cap 500), change_type Start|Step-up|Maintain|Step-down|Stop, stop_reason (Course completed|Side effects|Not effective|Patient request|Other), stop_reason_other (<=140)}; `start_date` (date; -7 to +60 days of today), `note` (<=1000 by rule, input cap 5000), `attachment` (ticket from attachment_upload)
- Response: `prescription` id, `rx_number` RX-YYYY-NNNN, `issued_on`, `pdf` {file, file_name}; no URL (use prescriptions.pdf)
- Idempotency-Key: yes
- Errors: OUT_OF_SCOPE 403; FORBIDDEN 403 "Only a doctor can issue a prescription."; VALIDATION_ERROR keyed `start_date`, `lines`, `lines.<i>.<field>` (rule errors) or `rows.<i>.<field>` (input errors); `fields.note`; `fields.ticket` / `fields.size` / `fields.attachment` (ticket reused). Single transaction.

### prescriptions.pdf
- GET `portal.prescriptions.pdf`
- Capability: `prescription.view` (Business Admin, Clinic Admin, Endocrinologist, Dietitian, Gym Trainer)
- Rate limit: none stated
- Inputs: `prescription` (required)
- Response: `url`, `url_expires_in` 300, `file_name`
- Idempotency-Key: n/a
- Errors: NOT_FOUND 404 (unknown or no PDF); OUT_OF_SCOPE 403. Audited even though GET.

### prescriptions.attachment_upload
- POST `portal.prescriptions.attachment_upload`
- Capability: `prescription.issue`
- Rate limit: none stated
- Inputs: `patient`, `file_name` (1..140; pdf/jpg/jpeg/png), `size` (1..10 MiB), all required
- Response: `upload_url`, `upload_expires_in` 300, `method` PUT, `headers`, `ticket` (-> `issue.attachment`), `ticket_expires_in` 3600
- Idempotency-Key: not mentioned
- Errors: OUT_OF_SCOPE 403; VALIDATION_ERROR `fields.file_name` / `fields.size`. Does not check user is a doctor. One attachment per prescription.

### medicines.summary
- GET `portal.medicines.summary`
- Capability: `prescription.view`
- Rate limit: none stated
- Inputs: `patient` (required)
- Response: `can_prescribe` (show Prescribe only if true), `ongoing[]` string, `next_dose` {medicines[], summary, text, tomorrow, when}|null, `last_prescription` {prescription, rx_number, issued_on, prescriber, pdf (File id), file_name}|null, `ending_soon[]` {medication, name, end}
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403

### medicines.card
- GET `portal.medicines.card`
- Capability: `prescription.view`
- Rate limit: none stated
- Inputs: `patient` (required)
- Response: `can_prescribe`, `prescriptions[]` {prescription, rx_number, issued_on, prescriber, pdf, file_name} (only those with a PDF, newest first), `medicines[]` {medication, name, dose, issued_on|null, prescriber|null, status, steps[string]}
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403

### medicines.day
- GET `portal.medicines.day`
- Capability: `prescription.view`
- Rate limit: none stated
- Inputs: `patient` (required), `date` (default today; past/future allowed)
- Response: `day`, `empty` ("No medicines are due on this date." or null), `groups[]` {slot, heading, window, doses[] {medication, name, form, strength, amount, frequency, time, instructions, change_label, colour (int), label_colour}}
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403. Key groups on `heading`.

### medicines.history
- GET `portal.medicines.history`
- Capability: `prescription.view`
- Rate limit: none stated
- Inputs: `patient` (required), `status` Ongoing|Finished|Stopped
- Response: `empty` (only if patient has no medicines at all), `courses[]` {medication, name, form, colour, status, end, stopped_on, stop_detail, text, view_prescription, steps[] {step, change_label, label_colour, dose, dates, period, length, start, end, starts, current, when, prescription, rx_number, pdf, file_name, prescriber}}; ongoing first then by name; no paging
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403

---

## Gym trainer

### activity.trainer
- GET `portal.activity.trainer`
- Capability: `workout_plan.view` (Business Admin, Clinic Admin, Endocrinologist, Dietitian, Gym Trainer)
- Rate limit: none stated
- Inputs: `patient` (required)
- Response: `current`, `upcoming` (each Trainer|null), `history[]` newest first (includes current and upcoming); Trainer = {trainer (staff id), name, clinic, effective_from, ended_on (first day WITHOUT them)}. `current` null = "Not assigned".
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403

### activity.trainer_options
- GET `portal.activity.trainer_options`
- Capability: `trainer.assign` (Business Admin, Clinic Admin)
- Rate limit: none stated
- Inputs: `patient` (required)
- Response: `choices[]` {trainer, name}; sorted by name; empty if patient has no clinic
- Idempotency-Key: n/a
- Errors: OUT_OF_SCOPE 403

### activity.assign_trainer
- POST `portal.activity.assign_trainer`
- Capability: `trainer.assign`
- Rate limit: none stated
- Inputs: `patient`, `trainer`, `effective_from` (date, today or later) required; `keep_plan` (default true; false is stored but does nothing yet)
- Response: `assignment`, `current`, `upcoming`
- Idempotency-Key: not mentioned
- Errors: OUT_OF_SCOPE 403; VALIDATION_ERROR (first failure only): `fields.effective_from` past, `fields.patient` no clinic, `fields.trainer` not in options / already trainer from that date. A new change replaces any not-yet-started one.

---

## Masters

All masters: no rate limit stated, no Idempotency-Key mentioned. Capability noted per group. Delete = `{id, modified}` -> `{id}`.

### masters.medications
- GET `portal.masters.medications`; capability `masters.medications` (Business Admin, Clinic Admin, Endocrinologist)
- Inputs: none (no paging/search)
- Response: `count`, `medications[]` {id, medication, generic_name, dosage_form, strengths[] (first is default), unit, default_dosage, default_duration, when_to_take, app_label, active, modified, updated}
- Errors: none. Keep `modified` per row.

### masters.medication_options
- GET `portal.masters.medication_options`; capability `masters.medications`
- Inputs: none
- Response: `units[]`, `when_to_take[]`, `periods` ["Hour","Day","Week","Month"]
- Errors: none

### masters.save_medication
- POST `portal.masters.save_medication`; capability `masters.medications`
- Inputs required: `medication` (1..100), `dosage_form`, `strengths` (one comma-separated string e.g. "0.25 mg, 0.5 mg", max 1000), `when_to_take` (enum). Optional: `id`+`modified` (edit), `generic_name`, `default_dosage`, `default_duration`, `app_label` (<=30), `active` (default true)
- Response: Medication row (`id` may change on rename)
- Errors: 422 duplicate name (`fields.medication`), `fields.modified`; strength-format errors (no `fields`): "Row n: write a strength as an amount and a unit", unit not in list, units list empty, amount 0, mixed units, duplicate strength, no strengths, unit change after prescribed, missing linked dosage form/dosage/duration ("Could not find ..."); NOT_FOUND 404; CONFLICT 409. Edit replaces all fields (omitted optional is cleared). Rename done via changed `medication`.

### masters.delete_medication
- POST `portal.masters.delete_medication`; capability `masters.medications`
- Inputs: `id`, `modified` (required in practice)
- Response: `{id}`
- Errors: 422 `fields.modified`; NOT_FOUND 404; CONFLICT 409; 422 in use (no `fields`; offer inactive/rename)

### masters.dosage_forms
- GET `portal.masters.dosage_forms`; capability `masters.medications`
- Inputs: none
- Response: `count`, `dosage_forms[]` {id, dosage_form, modified, updated}
- Errors: none

### masters.save_dosage_form
- POST `portal.masters.save_dosage_form`; capability `masters.medications`
- Inputs: `dosage_form` (required, 1..140), `id`+`modified` (edit = rename)
- Response: DosageForm row
- Errors: 422 duplicate (`fields.dosage_form`), `fields.modified`; NOT_FOUND 404; CONFLICT 409

### masters.delete_dosage_form
- POST `portal.masters.delete_dosage_form`; capability `masters.medications`
- Inputs: `id`, `modified`
- Response: `{id}`
- Errors: 422 `fields.modified`; NOT_FOUND; CONFLICT; 422 in use ("Rename it instead"; no inactive flag)

### masters.dosages
- GET `portal.masters.dosages`; capability `masters.medications`
- Inputs: none
- Response: `count`, `dosages[]` {id, dosage, app_label|null, weekly, per_day, times[] {time|null, strength (amount per intake), slot|null (read-only)}, modified, updated}
- Errors: none. Marley-seeded rows may have null `app_label`/`time`/`slot`.

### masters.save_dosage
- POST `portal.masters.save_dosage`; capability `masters.medications`
- Inputs required: `dosage` (1..140), `app_label` (1..30), `times[]` (1..24 rows of {time (HH:MM), strength number >0 <=1000}); optional `weekly` (default false), `id`+`modified`
- Response: Dosage row
- Errors: 422 duplicate (`fields.dosage`); "Row n: HH:MM is listed twice" (no `fields`); `fields.modified`; NOT_FOUND; CONFLICT. Edit replaces all time rows.

### masters.delete_dosage
- POST `portal.masters.delete_dosage`; capability `masters.medications`
- Inputs: `id`, `modified`
- Response: `{id}`
- Errors: 422 `fields.modified`; NOT_FOUND; CONFLICT; 422 in use

### masters.durations
- GET `portal.masters.durations`; capability `masters.medications`
- Inputs: none
- Response: `count`, `durations[]` {id (e.g. "3 Day"), number, period, modified, updated}; ordered by period then number
- Errors: none

### masters.add_duration
- POST `portal.masters.add_duration`; capability `masters.medications`
- Inputs: `number` int 1..10000, `period` Hour|Day|Week|Month (both required). Add and delete only, no edit.
- Response: Duration row
- Errors: 422 duplicate (`fields.number`)

### masters.delete_duration
- POST `portal.masters.delete_duration`; capability `masters.medications`
- Inputs: `id`, `modified`
- Response: `{id}`
- Errors: 422 `fields.modified`; NOT_FOUND; CONFLICT; 422 in use (cannot delete or rename)

### masters.lab_tests
- GET `portal.masters.lab_tests`; capability `masters.lab_tests` (Business Admin, Clinic Admin, Endocrinologist)
- Inputs: none
- Response: `count`, `lab_tests[]` {id, lab_test, unit, normal_range|null, oasis_field|null, active, modified, updated}
- Errors: none

### masters.lab_test_options
- GET `portal.masters.lab_test_options`; capability `masters.lab_tests`
- Inputs: none
- Response: `oasis_fields[]` (each maps to one lab test only; send null for none), `units[]` (suggestions; new units accepted)
- Errors: none

### masters.save_lab_test
- POST `portal.masters.save_lab_test`; capability `masters.lab_tests`
- Inputs required: `lab_test` (1..140), `unit` (1..140). Optional: `normal_range` (display text, <=140), `oasis_field`, `active` (default true), `id`+`modified`
- Response: LabTestRecord row
- Errors: 422 `fields.lab_test` duplicate (also vs vital signs); `fields.oasis_field` (not in list / already used by another lab test); `fields.unit` too close to existing; "has values, so its unit and type can't be changed" (no `fields`); rare "Could not find Permitted Unit" (retry); `fields.modified`; NOT_FOUND (incl. non-lab template); CONFLICT. Edit replaces all fields; rename follows values.

### masters.delete_lab_test
- POST `portal.masters.delete_lab_test`; capability `masters.lab_tests`
- Inputs: `id`, `modified`
- Response: `{id}`
- Errors: 422 `fields.modified`; NOT_FOUND; CONFLICT; 422 "has values" (ever recorded) / "in use" (no `fields`)

### masters.diet_templates
- GET `portal.masters.diet_templates`; capability `masters.diet_templates` (Business Admin, Clinic Admin, Dietitian)
- Inputs: none
- Response: `count`, `diet_templates[]` {id, template, calories, protein, carbohydrate, fat, fibre (all int), modified, updated}; last updated first
- Errors: none

### masters.save_diet_template
- POST `portal.masters.save_diet_template`; capability `masters.diet_templates`
- Inputs required: `template` (name, <=60 after tidy), `calories` 800-4000, `protein` 20-300, `carbohydrate` 20-500, `fat` 10-200, `fibre` 5-80 (all whole numbers). Optional `id`+`modified`
- Response: DietTemplate row
- Errors: 422 per field (`fields.template` mandatory/too long/duplicate; each macro range); `fields.modified`; NOT_FOUND; CONFLICT. Only first broken rule returned. Non-integers fail input validation with validator wording.

### masters.delete_diet_template
- POST `portal.masters.delete_diet_template`; capability `masters.diet_templates`
- Inputs: `id`, `modified`
- Response: `{id}`
- Errors: 422 `fields.modified`; NOT_FOUND; CONFLICT. Never "in use".

---

## Privacy notice

### privacy.editor
- GET `portal.privacy.editor`
- Capability: `settings.privacy` (Business Admin)
- Rate limit: none stated
- Inputs: none
- Response: `current` {id, version, published_on}|null (null on a new site), `fields` {organisation, officer_name, officer_email, officer_phone, retention}, `history[]` {id, version, note, published_by, published_by_name, published_on} newest first, `next_version` (e.g. "1.0", "1.1")
- Idempotency-Key: n/a
- Errors: none

### privacy.preview
- POST `portal.privacy.preview`
- Capability: `settings.privacy`
- Rate limit: none stated
- Inputs (all optional strings, default ""): `organisation`, `officer_name`, `officer_email`, `officer_phone` (<=140), `retention` (<=5000)
- Response: `version` (next), `organisation`, `grievance_officer` {name,email,phone}, `summary[]` and `sections[]` of {heading, text}. Saves nothing.
- Idempotency-Key: n/a
- Errors: none (422 only for over-length)

### privacy.publish
- POST `portal.privacy.publish`
- Capability: `settings.privacy`
- Rate limit: none stated
- Inputs: `current` (required; `current.id` from editor, or null), the five fields as above (all must be non-empty to publish), `note` (<=140)
- Response: `id`, `version`, `editor` (refreshed Editor)
- Idempotency-Key: not mentioned (uses `current` as concurrency token)
- Errors: CONFLICT 409 (stale `current`, checked first; two simultaneous publishes -> one 409); VALIDATION_ERROR "first version is published in Desk" (no version yet); "Fill every field before publishing." (`fields` per empty); `fields.officer_email` / `officer_phone`; "[DRAFT]" text left in a field (may name a field not on the form, so show message at top); "Nothing has changed since the current version." (no `fields`; note-only change does not count)

---

## Things that look ambiguous or inconsistent

- Rate limits: only `patient.create` (60/h), the mobile lookup limits (30/h on `book`, `book_counselling`; 30/h other-clinic lookups on `patient.create`) and `send_app_link` (3 per 24 h) are stated. The "Sign-in" line of every other endpoint lists no rate limit, so it is unclear whether none exists or the guide omits it. `RATE_LIMITED` is listed in shared errors only on endpoints that have a limit.
- `files.init_upload`: `category` is typed `string | null` (optional) but the error says it is required ("Choose Prescription or Report.", while valid values are `Prescriptions`/`Reports`). The error text says singular, the enum is plural.
- `files.init_upload` / `files.complete` / `files.get_url` have no leading description and no stated rate limit. `files.get_url` is a POST but behaves like a read, and the note says each call is audited.
- `files.complete` note says "Only ... files" and "Upload failed" cases with no `fields`, so the UI can only show the generic message in those cases.
- `records.view` and `records.download` are POST (not GET) even though they mostly read; `records.view` has a side effect (marks seen), `download` does not. Neither lists Idempotency-Key.
- `records.documents` `pages` is always null although typed `integer | null`; `size` can be null.
- `portal.records.documents` `page` has no stated maximum, but `patient.patients` has `page` max 100000.
- Pagination page sizes differ: patients/records use the enum 20/100/500/2500 (default 20), scheduling uses 1..100 (default 25), notifications use `limit` 1..100 (default 30). `callbacks_list` returns no `total`; `after_counselling` does.
- `scheduling.appointments` `service` is a plain string, and the guide lists `endocrinologist|nutritionist|gym_trainer|counselling` as known keys; `psychologist` is mentioned as accepted-but-matches-nothing, so the accepted set is not clearly defined. `clinic` filter silently returns nothing for an unreachable clinic (no 403) while `day_view`, `after_counselling` and `callbacks_list` return 403 OUT_OF_SCOPE for the same case.
- Appointment `practitioner.role` shows "Gym trainer" (lowercase t) while the care-team key is "Gym Trainer".
- `scheduling.appointments` summary says the "Past" banner `needing_outcome` counts Booked/Moved visits that have started, and status `Awaiting Outcome` is a derived status, while `consultations.today` filters to Booked/Moved/Completed/Didn't Attend but its row status can be `Awaiting Outcome`. The relationship between Past tab and "Awaiting Outcome" is not fully explained.
- `scheduling.book` error table: `SLOT_TAKEN` is used for many unrelated causes (unknown practitioner, clinic with no booking unit, wrong mode, closed, past), so the UI cannot distinguish them.
- `scheduling.book`/`move`/`cancel` etc. mention `CONFLICT` for deadlocks but the shared-errors line is the only place `IDEMPOTENCY_KEY_REUSED` and `REQUEST_IN_PROGRESS` appear. No guidance on header format or key reuse behaviour in sections 840+.
- `scheduling.move` note: "A retry without an Idempotency-Key gets 422 (same time)" but also says the Idempotency-Key is optional ("send ... to make retries safe"); a lost response without a key leaves the UI unable to tell the move succeeded.
- `scheduling.after_counselling` capability is `callback.work` but it also requires `appointment.book` (403 FORBIDDEN otherwise); both default to the same roles but this dual requirement is not shown on the capability line.
- `scheduling.book_counselling` appears to need both `callback.work` and `appointment.book` too (two different OUT_OF_SCOPE messages), also not on the capability line.
- `scheduling.consultations` `link.url` is always null; the URL only comes from `join`. But `appointments` row `attend.link.url` is populated for front desk or own practitioner, so two different link rules coexist.
- `callback_details.call_log[].called_by` returns the staff email (user id) while the appointment history deliberately never returns an email ("Staff" fallback). Inconsistent PII handling.
- `callbacks_list` `source` includes `App call-back` but `add_callback` accepts only `WhatsApp`|`Phone call`; fine, but `help_with` in the list can be null while the app flow presumably always sets it.
- `log_call` `outcome` values contain an em dash (U+2014) and are shown in the guide as `—` escapes in the schema; exact string match is required and easy to get wrong.
- `prescriptions.issue`: input limit for `instructions` is 500 (`rows.<i>.instructions`) but the rule limit is 200 ("Row N: Instructions can have at most 200 characters."); `note` input cap is 5000 but rule cap is 1000. Two different field-key prefixes (`rows.<i>` vs `lines.<i>`) for the same row. `attachment` input max length 4000 (it is a ticket).
- `prescriptions.issue` `rows` is required with max 30 but no min in the schema; "Add at least one medicine." is a rule error (`lines`), not an input error.
- `prescriptions.attachment_upload` does not check that the user is a doctor, so a non-doctor only finds out at `issue`. The UI should gate on `medicines.*` `can_prescribe`.
- `prescriptions.issue` response gives the PDF `file` id only; to open it you must call `prescriptions.pdf` (needs `prescription.view`), not `files.get_url` (needs `document.view`). Roles differ (Gym Trainer has `prescription.view` but not `document.view`).
- Prescription "status" values on `medicines.card` `medicines[].status`, `courses[].status` and `colour`/`label_colour` are untyped strings/ints with no enumeration beyond the history filter (Ongoing/Finished/Stopped). `change_label` values are not listed.
- `medicines.summary`/`card` `Prescribed.pdf` is a File id (string) while elsewhere `pdf` is an object `{file, file_name}` (`prescriptions.issue`).
- `assessment.questions` `Question.kind` allows `rating` and `multiple`, but how `answers` values are encoded for each kind (and the unit-object form for numbers) is not specified; `answers` and `labs` are `dict[str, any]`.
- `assessment.save` input `labs` is `dict[str, any]` and section 7 lab codes vs `answers` (lab codes in `answers` are "Unknown question"); the exact value shape for a unit object is not given.
- `assessment.get` `badges` covers "1".."6"; `complete` keys presumably "1".."7" but the guide does not say.
- `patient.overview` says assessment card has 7 domains "from the docs, not verified here"; `domains` can have null points/max/percent for domains 6 and 7.
- `patient.overview` `records` is documented as "5 newest" but the header says `pages` always null; also `header.onboarding` vs the create response's `onboarding_status` use different shapes.
- `patient.patients` rows `onboarding.status` "Awaiting patient" is sent when the DB value is empty, so the UI cannot distinguish "never started" from "awaiting patient".
- `patient.patients` `chip` values `active` and `inactive` are described only by name; `complete` vs `pending` semantic (pending = "onboarding not complete" per the `pending` count) is only inferred.
- `patient.create` documents `OUT_OF_SCOPE` (403) for an unknown clinic while another row describes a 422 "Choose a clinic from the list" race; `mobile` validation message says "10-digit" while `alternate_phone` has no stated format. `NewPatient.whatsapp` is required but the UI note says `false` means "not asked"; the UI needs a tri-state to represent "not asked" but the API only takes boolean.
- `patient.create` "Patients must be 18 or older." means paediatric patients cannot be added at all; probably intended but not flagged as a rule elsewhere.
- `patient.accepted_consent` `notice` is `dict[str, any]` here but `AcceptedNotice.notice` in `app_account` is a `string` (plus `version`). Two different shapes for the same concept.
- `patient.app_account` `consent` is an `AcceptedNotice | null` with `notice` string; `accepted_consent` returns a full notice object with no `version`.
- `notifications.list` `unread_count` counts all unread, but the list excludes Frappe's own notifications; so "unread" in the bell may differ from the count if the count includes them (the note says only Fixobese rows are counted for the list; for the count it says "every unread notification of the user"). Unclear whether Frappe rows are included in the count.
- `notifications.list`: `before` returns the boundary row again, so a page of `limit: 1` can never advance; guide says use `limit >= 2`, but the default (30) and `has_more` semantics ("more rows exist than limit") are slightly ambiguous when the boundary row is included.
- Masters: `masters.medications` capability default roles include Endocrinologist and Clinic Admin, while `masters.document_types` is Business Admin only. `Record` edit on masters "replaces every field" for medications, lab tests, but for document types `active`, `visible_to_patient` and `who_can_upload` have defaults (true/true/"Patient and clinic"), so omitting them on an edit may silently reset them rather than clear them.
- Master delete endpoints take `modified` as `string | null` (optional) in the schema but return 422 `fields.modified` if missing, so it is effectively required.
- `masters.save_medication` response `generic_name` is `string` while the list says `generic_name` string too, but input allows null; `unit` is null-able in output. `strengths` is a single comma-separated string on input but `string[]` on output; strengths containing commas or compound units ("500 mg/5 ml") are refused with no `fields`, so the UI cannot highlight the row.
- `masters.save_medication` errors for strengths have no `fields` key, so they cannot be attached to the strengths input except by parsing "Row {n}".
- `masters.lab_test_options.units` is a suggestion list but `masters.medication_options.units` is a closed list (new units only through Desk); inconsistent behaviour for "units".
- `masters.save_dosage_form`: no `active` flag, so a dosage form in use can only be renamed, never retired.
- `masters.diet_templates` template name: input max length 1000 but rule limit is 60.
- `privacy.publish` `current` is typed `string | null` and required; the "first version is published in Desk" error means a new site cannot use the portal to publish version 1.0 even though `editor` returns `next_version: "1.0"` and `preview` works.
- `privacy.publish` `[DRAFT]` check can name fields not on the form (carried from the previous version), so the field-level error may point at a field the user cannot edit.
- Guide mentions "Marley" (underlying Healthcare app) behaviours (appointments "cancelled with Marley's button", Marley's own appointments never appear) without explaining; `Marley's own` visits give OUT_OF_SCOPE rather than NOT_FOUND.
- `scheduling.day_view` `days` "may be empty", and `day` falls back to today even when closed; behaviour for a closed/holiday `day` sent explicitly is "any date accepted" with no indication that it is closed.
- `scheduling.set_meeting_link` removal (`link: null`) is allowed on a started-but-not-over visit and tells nobody; the `provider` can be null on removal with no prior link, `changed` semantics for that case are unspecified.
- Meeting-link visibility: `consultations.link` shows `{url:null, provider}` for the doctor, and `join` returns the real URL, but `appointments` row can show `url` to the practitioner directly; no rule says which the Next.js UI should use for the doctor view.
- Idempotency: guide says "send Idempotency-Key to make retries safe" only on some POSTs. `set_active`, `assessment.save`, `assign_trainer`, `files.init_upload`, `attachment_upload`, `records.view/download`, masters and privacy endpoints do not mention it, so behaviour if sent is unknown.
- "What isn't built yet" says Records rename/move/delete (C29) and free-slot search (B36) are missing: the booking UI cannot offer available slots, only a free-typed time, and `nutritionist_after` is a preview only.
