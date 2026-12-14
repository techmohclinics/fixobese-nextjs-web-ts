# SHR-005 — Lab and body-composition values table

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (read-only for Dietitian; Endocrinologist adds readings via END slot) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | SHR-002, SHR-011, FND UI primitives (table, sparkline/chart wrapper) |
| FRD reference | Endo §4.6, §9.6; Dietitian §5.1 |

**Progress (2026-12-14)** — Built: `ValuesCard` on the Overview tab from `values` of `portal.patient.overview`: title and "Manual entry · Phase 1" tag, helper text, lab table (parameter with unit, three month columns, trend sparkline with a text alternative that names the parameter), empty state, body fat / muscle mass block (latest value, source, trend, OASIS note) and an optional `readingActions` slot for END. The ERP already buckets by clinic-local month and limits to three months (AC-11, 12 are the server's). Tests TC-SHR-005-01 to 06, 08, 09, 12. Open: `Sparkline` got an optional `label` prop; a reading from the assessment shows "From assessment" (proposed label); sparkline spans all three months with gaps; the slot is not yet passed by the portals (END); not checked in a browser.

**Description.** Read-only table 'Lab & body-composition values' for the last 3 months with monthly columns and a trend sparkline per parameter, tagged 'Manual entry · Phase 1'. A second block shows the patient's body fat % and muscle mass % (latest value, source, trend). The '+ Record reading' action and its validation (body fat 3–70%, muscle mass 10–70%, one decimal) belong to END tasks; this task provides the extension slot and the display of the resulting source labels.

**Scope**
- In: table, month columns (current + previous two calendar months in clinic timezone), sparkline, empty cell handling, Body fat / Muscle mass rows with source 'Added by patient' / 'Recorded at clinic', note that lab values mapped to OASIS update step 7, `readingActions` slot.
- Out: entering lab values (Admin Records entry), '+ Record reading' dialog and validation (END), PDF reading/OCR (none), OASIS recalculation (backend).

**Acceptance criteria**
- AC-1 Given the card, Then the title is 'Lab & body-composition values' with the tag 'Manual entry · Phase 1'.
- AC-2 Given columns, Then they are: Parameter (name and unit, e.g. 'HbA1c %', 'Fasting glucose mg/dL', 'Weight kg', 'Body fat %'), one column per month for the last 3 months (e.g. Jul, Aug, Sep when viewed in September), and Trend.
- AC-3 Given a month has several readings, Then the column shows the latest reading of that month; a month with none shows '—' and the sparkline skips it. Values show as entered (no unit conversion, no rounding beyond the stored precision).
- AC-4 Given fewer than 2 values in the window, Then the sparkline renders a single dot (1 value) or nothing (0 values) and never an error; the row stays visible.
- AC-5 Given a trend, Then the sparkline has a text alternative ('HbA1c: 7.4, 7.1, 6.8') and is not colour-coded as good/bad (no clinical interpretation).
- AC-6 Given no lab data at all, Then the table body shows 'No values entered yet.' (proposed) and the 'Manual entry · Phase 1' tag stays.
- AC-7 Given the note, Then 'Values are entered by Admin / Super-admin in Records entry; uploaded PDFs are not read automatically.' and 'Lab values mapped to an OASIS field update step 7 of the score.' are shown (one helper paragraph).
- AC-8 Given Body fat and Muscle mass, Then two rows 'Body fat %' and 'Muscle mass %' show the latest value, the source ('Added by patient' or 'Recorded at clinic') and a trend sparkline; a row with no readings shows '—' for value and source.
- AC-9 Given a Dietitian (no `readingActions` slot), Then no '+ Record reading' control exists in the DOM; given an Endocrinologist, Then the slot content from END is rendered next to the Body fat / Muscle mass heading.
- AC-10 Given body fat / muscle mass readings, Then a helper line states they do not change the OASIS score (proposed wording from FRD: 'These readings do not change the OASIS score; the Fittr values entered by Admin in step 6 do.').
- AC-11 Given a reading at the month boundary (2026-12-31T20:00:00Z, which is 01 Jan 2027 01:30 in Asia/Kolkata), Then it is bucketed by the clinic-local date (January), never by the browser timezone (SHR-013).
- AC-12 Given values whose month is outside the window, Then they are not shown in this table.

**Checklist**
- [ ] Dev  [ ] Labels  [ ] Authorization (server scope; read-only for all roles here)  [ ] Audit (N/A; reading creation audited by END)  [ ] Notifications (N/A)  [ ] API adapter (`getLabValues`, `getBodyCompositionReadings`)  [ ] Accessibility (table semantics, sparkline alt text)  [ ] Responsive (month columns scroll horizontally)  [ ] Tests written  [ ] Docs (slot contract)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| PATIENT_LABS_TITLE | Lab & body-composition values | Card title |
| PATIENT_LABS_TAG | Manual entry · Phase 1 | Tag |
| PATIENT_LABS_COLUMN_PARAMETER | Parameter | Column |
| PATIENT_LABS_COLUMN_TREND | Trend | Column |
| PATIENT_LABS_PARAMETER_LABEL | {name} {unit} | Parameter cell |
| PATIENT_LABS_HELPER | Values are entered by Admin / Super-admin in Records entry; uploaded PDFs are not read automatically. Lab values mapped to an OASIS field update step 7 of the score. | Helper (the text is FRD 4.6 Validations combined) |
| PATIENT_LABS_EMPTY (proposed) | No values entered yet. | Empty state |
| PATIENT_LABS_SPARKLINE_ARIA | {name}: {values} | Sparkline aria-label |
| PATIENT_LABS_BODY_TITLE | Body fat and muscle mass | Sub-heading (proposed) |
| PATIENT_LABS_BODY_FAT_LABEL | Body fat % | Row |
| PATIENT_LABS_MUSCLE_MASS_LABEL | Muscle mass % | Row |
| PATIENT_LABS_SOURCE_PATIENT_LABEL | Added by patient | Source |
| PATIENT_LABS_SOURCE_CLINIC_LABEL | Recorded at clinic | Source |
| PATIENT_LABS_BODY_COLUMN_LATEST | Latest | Column (proposed) |
| PATIENT_LABS_BODY_COLUMN_SOURCE | Source | Column (proposed) |
| PATIENT_LABS_OASIS_NOTE | These readings do not change the OASIS score; the Fittr values entered by Admin in step 6 do. | Helper |
| existing: PATIENT_VALUE_NONE_LABEL (SHR-013) | | |

(The '+ Record reading' button, dialog, 'Measurement', 'Value' labels and range errors are defined in the END task that owns that dialog.)

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-005-01 | Component | P0 | Now = Sep 2026 | Render | Title, tag 'Manual entry · Phase 1'; columns Parameter, Jul, Aug, Sep, Trend | AC-1, AC-2 |
| TC-SHR-005-02 | Unit | P0 | HbA1c readings: Aug 3 = 7.4, Aug 20 = 7.1, Sep 5 = 6.8 | Bucket by month | Jul '—', Aug 7.1 (latest), Sep 6.8 | AC-3 |
| TC-SHR-005-03 | Component | P1 | Rows with 0, 1, 3 values | Render | No sparkline, single dot, 3-point line; no errors | AC-4 |
| TC-SHR-005-04 | A11y | P2 | HbA1c 7.4, 7.1, 6.8 | Inspect | aria-label 'HbA1c %: 7.4, 7.1, 6.8'; no good/bad colour | AC-5 |
| TC-SHR-005-05 | Component | P1 | No labs | Render | 'No values entered yet.'; tag still shown | AC-6 |
| TC-SHR-005-06 | Component | P1 | any | Render | Helper text exact | AC-7 |
| TC-SHR-005-07 | Component | P0 | Body fat 31.4 'Added by patient'; muscle mass none | Render | Row shows 31.4 + 'Added by patient'; muscle row '—' | AC-8 |
| TC-SHR-005-08 | Component | P0 | Dietitian vs Endo contexts | Render | No '+ Record reading' for Dietitian; Endo shows slot content | AC-9 |
| TC-SHR-005-09 | Component | P2 | any | Render | OASIS note exact | AC-10 |
| TC-SHR-005-10 | Unit | P1 | Browser TZ America/New_York; clinic TZ Asia/Kolkata; reading 2026-12-31T20:00:00Z | Bucket | Counted in Jan 2027 (clinic-local), not Dec 2026 | AC-11 |
| TC-SHR-005-11 | Unit | P2 | Reading dated June (4 months back) | Render | Not in table | AC-12 |
| TC-SHR-005-12 | Authz | P0 | Out-of-scope patient | Direct API call | 404 same as SHR-002 | scope |
| TC-SHR-005-13 | Component | P1 | API 500 | Render | Section error + Try again | error state |
| TC-SHR-005-LBL | Unit | P1 | none | Label check | Keys exist; no hard-coded strings | all |
