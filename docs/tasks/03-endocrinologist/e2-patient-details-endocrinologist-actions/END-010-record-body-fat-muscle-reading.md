# END-010 — Record body-fat / muscle reading

| Field | Value |
| ----- | ----- |
| Epic | E2 Patient details endocrinologist actions |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-1 (readings endpoint); UI buildable against a stub |
| Depends on | SHR-005 (labs/body composition card), END-009, END-029 |
| FRD reference | Endocrinologist.txt 4.6, 11 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — There is no readings endpoint. Lab values are written through `portal.assessment.save` (`labs`) and read from `portal.patient.overview`; body-fat/muscle may fit there. Confirm with the ERP team. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**ERP guide v2 (2026-12-15)** — `portal.health.record_body_comp` (capability `measurement.record_body_comp`, Endocrinologist holds it) records body fat or muscle mass; `portal.health.summary`/`history` read the readings. No longer waiting on the ERP.

**Description** — In the 'Lab & body-composition values' card, rows 'Body fat %' and 'Muscle mass %' show latest value, source ('Added by patient' / 'Recorded at clinic') and trend (SHR-005). This task adds '+ Record reading', which opens 'Record a reading' with a Measurement select (Body fat %, Muscle mass %) and a Value. The reading is saved with today's date and the source 'Recorded at clinic'. These readings do not change the OASIS score; the Fittr values entered by Admin in step 6 do.

**Scope** — In: button, dialog, validation, save, refresh of the card. Out: OASIS score (backend), Fittr/lab entry (Admin), edit or delete of a reading (not in FRD).

**Acceptance criteria**
- AC-1 Given Endocrinologist on Patient Details, Then '+ Record reading' is shown in the labs card; for other roles it is not.
- AC-2 Given the dialog, Then it shows Measurement (select: Body fat %, Muscle mass %) and Value (numeric), both mandatory.
- AC-3 Given Measurement = Body fat %, When Value is 2.9 / 3.0 / 70.0 / 70.1, Then 2.9 and 70.1 are rejected with 'Body fat must be between 3% and 70%.'; 3.0 and 70.0 are accepted.
- AC-4 Given Measurement = Muscle mass %, When Value is 9.9 / 10.0 / 70.0 / 70.1, Then 9.9 and 70.1 are rejected with 'Muscle mass must be between 10% and 70%.'; 10.0 and 70.0 are accepted.
- AC-5 Given Value 21.55, Then it is rejected with 'Use at most one decimal place.'; 21 and 21.5 are accepted; comma and text are rejected; empty shows 'Enter a value.'
- AC-6 Given a valid save, When the server confirms, Then the reading is stored with the clinic-local date of today and source 'Recorded at clinic', the dialog closes, the row's latest value, source and trend update and the toast 'Reading recorded.' shows.
- AC-7 Given the reading is saved, Then the patient's OASIS score, band and domain bars are unchanged.
- AC-8 Given a double-click on Save, Then one reading is created. Given two readings on the same day, Then the later one is the latest value (OD-new-10: FRD silent on same-day duplicates).
- AC-9 Given a server error or timeout, Then the dialog stays open with the entered values and an ERR_* message; no success toast.
- AC-10 Given a patient out of scope, Then the endpoint returns 403/404 and no reading is created; the create action is audited (user, role, action, patient, timestamp).

**Checklist** — [x] Dev  [x] Labels  [x] Authorization  [x] Audit  [x] Notifications (none specified)  [x] API adapter  [x] Accessibility (error association, numeric input mode)  [x] Responsive  [x] Tests written  [x] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_READING_ADD_BUTTON | + Record reading | Card button |
| ENDO_READING_DIALOG_TITLE | Record a reading | Dialog |
| ENDO_READING_MEASUREMENT_LABEL | Measurement | Field |
| ENDO_READING_MEASUREMENT_BODY_FAT | Body fat % | Option |
| ENDO_READING_MEASUREMENT_MUSCLE_MASS | Muscle mass % | Option |
| ENDO_READING_VALUE_LABEL | Value | Field |
| ENDO_READING_VALUE_PLACEHOLDER | e.g. 32.5 | Placeholder (proposed) |
| ENDO_READING_SOURCE_NOTE | Saved with today's date and the source 'Recorded at clinic'. | Helper (proposed) |
| ENDO_READING_NO_OASIS_NOTE | These readings do not change the OASIS score. | Helper (proposed) |
| ENDO_READING_VALUE_REQUIRED_ERROR | Enter a value. | Error (proposed) |
| ENDO_READING_BODY_FAT_RANGE_ERROR | Body fat must be between 3% and 70%. | Error (proposed) |
| ENDO_READING_MUSCLE_RANGE_ERROR | Muscle mass must be between 10% and 70%. | Error (proposed) |
| ENDO_READING_DECIMAL_ERROR | Use at most one decimal place. | Error (proposed) |
| ENDO_READING_SAVED_TOAST | Reading recorded. | Toast (proposed) |
| ENDO_READING_SOURCE_CLINIC | Recorded at clinic | Source value (reuse SHR-005 key if it already defines it) |
| existing | COMMON_BUTTON_SAVE, COMMON_BUTTON_CANCEL, PATIENT_LABS_* | Shared |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-010-01 | Component | P1 | Endocrinologist vs Dietitian | Render card | Button only for Endocrinologist | AC-1 |
| TC-END-010-02 | Component | P1 | Dialog | Open | Two fields; Measurement has exactly two options | AC-2 |
| TC-END-010-03 | Unit | P0 | Body fat | 2.9, 3.0, 70.0, 70.1 | Error, ok, ok, error | AC-3 |
| TC-END-010-04 | Unit | P0 | Muscle mass | 9.9, 10.0, 70.0, 70.1 | Error, ok, ok, error | AC-4 |
| TC-END-010-05 | Unit | P0 | Value input | '21', '21.5', '21.55', '21,5', 'abc', '' | ok, ok, decimal error, error, error, required | AC-5 |
| TC-END-010-06 | E2E | P0 | Patient FXO-0012 | Record Body fat 28.4 | Row shows 28.4, 'Recorded at clinic', today's date, toast | AC-6 |
| TC-END-010-07 | API | P0 | Score 57% High before | Record reading | Score, band, domain bars identical after | AC-7 |
| TC-END-010-08 | Component | P1 | Slow API | Double-click Save | One POST | AC-8 |
| TC-END-010-09 | API | P1 | API 504 | Save | Dialog open with values; error; no toast | AC-9 |
| TC-END-010-10 | Authz | P0 | Clinic B patient | POST reading | 403/404; no row; audit row | AC-10 |
| TC-END-010-11 | A11y | P2 | Dialog | Submit invalid | Error linked via aria-describedby; focus on Value | AC-3 |
| TC-END-010-LBL | Component | P1 | Labels | Label check | Pass | all |

**Progress notes (2026-12-15)** — Built: `+ Record reading` in the labs card (shown when the person holds `measurement.record_body_comp`), dialog with validation, `POST /api/patients/{id}/readings` calling `portal.health.record_body_comp` with an Idempotency-Key kept for the life of one dialog opening. The ERP rounds once, stamps today and the source clinic, and a second reading the same day replaces the first. The overview is reloaded after saving. Not checked in a browser: the test account is an Endocrinologist and creating data on the real ERP was not authorised.
