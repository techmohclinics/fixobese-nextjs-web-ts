# ADM-032 — Health data: readings tables and Record a reading

| Field | Value |
| ----- | ----- |
| Epic | A7 Patient details: Profile & settings tab |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B31 (health data): no readings endpoint; weight and waist go with B31 (guide) |
| Depends on | ADM-029, ADM-021, SHR-005, FND-017 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 2.3 Health Data, 7.1 Measurements |

**ERP guide v2 (2026-12-15)** — `portal.health.summary`, `portal.health.history`, `portal.health.record` (capability `measurement.record`, 60/h, Idempotency-Key) and `portal.health.record_body_comp` exist.

**Description** — Health data card of the Profile & settings tab: Height ('Height <value> cm · recorded at clinic <date>' or 'changed by the patient <date>', with a 'Check at next visit' tag when the patient changed it); Weight, Waist, Body Fat and Muscle Mass tables with the last six readings each, newest first: date, value with unit, source ('Added by you' for patient, 'Recorded at clinic' for staff). 'Record a reading' dialog: Measurement (Weight kg, Waist cm, Height cm, Body fat %, Muscle mass %) and Value (mandatory, one decimal place); saved with today's date and source 'Recorded at clinic'; the app updates straight away. Capabilities: `measurement.record` (weight, waist, height: Business Admin, Clinic Admin) and `measurement.record_body_comp` (body fat, muscle mass: also Endocrinologist, who records through END tasks; the shared dialog is reused). Ranges (FRD 2.3/7.1): weight 30-250 kg, waist 50-200 cm, height 120-220 cm, body fat 3-70%, muscle mass 10-70%. Conflict: the OASIS assessment ranges differ (weight 30-300 kg, height 100-230 cm, waist 40-200 cm, ADM-021); Open question 1: which governs which entry path. Rules: one reading per day per source (patient same-day reading replaces the first; a clinic reading on the same day is a separate row); a weight or waist reading also updates the OASIS answer it belongs to so the score recalculates; body fat and muscle mass do not change the OASIS score (the Fittr values of section 6 are separate). Open question 2: ADM-124 (other FRD) already specifies the body fat / muscle mass '+ Record reading' for Admin; this task must reuse it for those two measurements. SHR-005 already shows a body fat/muscle block and a '+ Record reading' extension slot for END; confirm the dialog is shared.

**Scope** — In: readings tables, height line and tag, Record a reading dialog, validation, source labels. Out: Charts and 1W/1M/3M/6M periods (app only), SHR-005 display.

**Acceptance criteria**
- AC-1 Given readings exist, When the card renders, Then each of Weight, Waist, Body Fat and Muscle Mass lists at most six readings newest first with date, value with unit and source text 'Added by you' or 'Recorded at clinic'.
- AC-2 Given the patient changed height, When rendered, Then the Height line reads 'Height <value> cm · changed by the patient <date>' with a 'Check at next visit' tag; a clinic value reads 'recorded at clinic <date>' with no tag.
- AC-3 Given the Record a reading dialog, When a value is outside its range (weight 30-250, waist 50-200, height 120-220, body fat 3-70, muscle mass 10-70) or has more than one decimal, Then an error is shown and Save is disabled.
- AC-4 Given a valid value, When Save is pressed and the server confirms, Then the reading appears at the top with today's date and 'Recorded at clinic'; before the answer nothing is added.
- AC-5 Given the user holds `measurement.record_body_comp` but not `measurement.record`, When the dialog opens, Then only Body fat % and Muscle mass % are offered.
- AC-6 Given the user holds neither capability, When the card renders, Then no 'Record a reading' button is drawn and the server refuses a direct call.
- AC-7 Given no readings, When rendered, Then each table shows 'No readings yet.'

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_HEALTH_TITLE | Health data | Card title |
| ADMIN_HEALTH_HEIGHT_CLINIC | Height {value} cm · recorded at clinic {date} | Height line |
| ADMIN_HEALTH_HEIGHT_PATIENT | Height {value} cm · changed by the patient {date} | Height line |
| ADMIN_HEALTH_CHECK_NEXT_VISIT_CHIP | Check at next visit | Tag |
| ADMIN_HEALTH_WEIGHT_TITLE | Weight | Table title |
| ADMIN_HEALTH_WAIST_TITLE | Waist | Table title |
| ADMIN_HEALTH_BODY_FAT_TITLE | Body Fat | Table title |
| ADMIN_HEALTH_MUSCLE_MASS_TITLE | Muscle Mass | Table title |
| ADMIN_HEALTH_SOURCE_PATIENT | Added by you | Source text |
| ADMIN_HEALTH_SOURCE_CLINIC | Recorded at clinic | Source text |
| ADMIN_HEALTH_RECORD_BUTTON | Record a reading | Button |
| ADMIN_HEALTH_RECORD_TITLE | Record a reading | Dialog title |
| ADMIN_HEALTH_MEASUREMENT_LABEL | Measurement | Field |
| ADMIN_HEALTH_VALUE_LABEL | Value | Field |
| ADMIN_HEALTH_RANGE_ERROR | Enter a value from {low} to {high} {unit}. | Error |
| ADMIN_HEALTH_DECIMAL_ERROR | Use at most one decimal place. | Error |
| ADMIN_HEALTH_SAVED_TOAST | Reading recorded. | Toast |
| ADMIN_HEALTH_EMPTY | No readings yet. | Empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-032-01 | API | P1 | 8 weight readings mixed sources | Render | 6 newest with correct source text | AC-1 |
| TC-ADM-032-02 | Component | P1 | Patient vs clinic height | Render | Tag only for patient change | AC-2 |
| TC-ADM-032-03 | Unit | P0 | Table per measurement | Values at/just outside limits; 70.55 | Limits enforced; decimal rule | AC-3 |
| TC-ADM-032-04 | API | P0 | Delayed success | Save weight 72.4 | Appears after response | AC-4 |
| TC-ADM-032-05 | Authz | P0 | Only measurement.record_body_comp | Open dialog | Only 2 measurements | AC-5 |
| TC-ADM-032-06 | Authz | P0 | Neither capability | Render; POST | No button; 403 | AC-6 |
| TC-ADM-032-07 | Component | P2 | No readings | Render | Empty text | AC-7 |
| TC-ADM-032-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-16)** — Health data card added to the Profile & settings tab: height line (clinic or patient wording, with the 'Check at next visit' tag), Weight, Waist, Body Fat and Muscle Mass tables with the last six readings and 'Added by you' / 'Recorded at clinic', and 'Record a reading' for weight, waist, height (`measurement.record` -> `portal.health.record`) and body fat, muscle mass (`measurement.record_body_comp`). Only the measurements the user may record are offered; with neither capability there is no button. Values are checked before sending (ranges of the ERP, one decimal) and added only after the ERP answers; one idempotency key per opening of the dialog. Route `/api/patients/<id>/health`. A weight or waist reading updating the OASIS answer, and the one-reading-per-day rule, are the ERP's. The ERP's ranges (weight 30-250, height 120-220, waist 50-200) are used; the OASIS ranges differ (open question 1). Tests TC-ADM-032-01..08. Not tried against the real ERP (it writes health data).
