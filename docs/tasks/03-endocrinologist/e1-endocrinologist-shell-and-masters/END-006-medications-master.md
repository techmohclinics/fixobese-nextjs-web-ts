# END-006 — Medications master

| Field | Value |
| ----- | ----- |
| Epic | E1 Endocrinologist shell and masters |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | END-003, END-004, END-005 (dropdown sources) |
| Depends on | END-002, END-029 |
| FRD reference | Endocrinologist.txt 9.2, 6.2, 11 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Endpoints exist: `portal.masters.medications/medication_options/save_medication/delete_medication`. Strengths are one comma-separated string on input; errors on strengths carry no `fields`. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Progress (2026-12-15)** — Built `/endocrinologist/medications`: list with all columns and an Active/Inactive badge; dialog with name (100), generic name (blank keeps the name), dosage form, strengths (comma separated text, sent as one string), default dosage and duration (from the ERP lists), app label (30), When to take, Status. The ERP checks strengths (unit list, same unit, duplicates, amount above 0, unit fixed once prescribed); its sentences have no field, so they show at the top of the dialog. Inactive replaces Archive (as the task says); a delete that the ERP refuses shows its sentence ("make it inactive or rename it"). **Not built:** seed data (AC-11, the ERP's), the strength preview, "Add at least one strength" for ", ," is checked in the form. Tests in `src/components/masters/records-masters.test.tsx` and `src/lib/masters/records-routes.test.ts`. Not checked in a browser or against the real ERP.

**Description** — Master of medicines doctors can prescribe: display name, generic name, dosage form, strengths, defaults (dosage, duration, When to take), app label and Active/Inactive status. It feeds the prescription table (END-014). Inactive medicines stay in existing dose histories and cannot be prescribed again. Medication settings (Super-admin) stay out of scope.

**Scope** — In: list, dialog, field validation, strengths parsing, status, seed data, inactive behaviour for pickers. Out: prescribing (END-014..END-019), Medication settings.

**Acceptance criteria**
- AC-1 Given the screen, Then subtitle 'Medicines doctors can prescribe — with dosage form, strengths and defaults'; columns ID, Generic name, Dosage form, Strengths, Default dosage, Default duration, App label, Default When to take, Status; button '+ Add Medication'.
- AC-2 Given Medication, When empty, Then mandatory error; 100 characters accepted, 101 rejected; duplicate (case-insensitive) shows 'A record with this name already exists.'
- AC-3 Given Generic name is blank, When saved, Then it is stored as the Medication name; a typed value such as 'Semaglutide (GLP-1)' is kept.
- AC-4 Given Dosage form, Then it is a mandatory dropdown of active Dosage forms (END-003).
- AC-5 Given Strengths (comma separated), When the user enters '0.25 mg, 0.5 mg, 1.0 mg', Then three strengths are stored trimmed in the entered order; '0.25 mg,, 0.5 mg' stores 2 (empty tokens ignored); duplicates ('0.5 mg, 0.5 MG') are rejected with an inline message; '' or ', ,' shows 'Add at least one strength.'
- AC-6 Given Default Dosage and Default Duration, Then both are optional dropdowns of the Dosage (END-005) and Duration (END-004) masters; clearing them is allowed.
- AC-7 Given App Label, Then optional, maximum 30 characters; when blank the app builds it from Dosage form + default Dosage (a weekly injection shows 'Weekly injection'); the helper explains this.
- AC-8 Given Default When to Take, Then it is a mandatory dropdown (After food, Before food, With food, Empty stomach, At bedtime, Any time) for new medications; legacy records without a value open and save other changes without being blocked (FRD: mandatory for new).
- AC-9 Given Status, Then Active or Inactive, default Active; an Inactive medication is hidden from the prescription Medication dropdown and rejected by the server on issue, but stays visible on existing dose histories and PDFs.
- AC-10 Given a medication has history, When strengths are edited, Then removing a strength that exists on an issued dose step does not alter that step (history keeps the stored dose text; OD-new-6). For this master 'Archive' means Status Inactive (no separate Archive button).
- AC-11 Given a fresh environment, Then seed data contains Semaglutide, Tirzepatide, Liraglutide, Metformin, Orlistat, Vitamin D3, Ondansetron (names exactly; strengths/defaults from the clinic, supplied as a seed file).

**Status transition notes** — Clinical sign-off required on seed strengths and defaults before UAT.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit (status changes included)  [ ] Notifications (n/a)  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs (seed list)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_MEDICATIONS_TITLE | Medications | Title |
| ENDO_MEDICATIONS_SUBTITLE | Medicines doctors can prescribe — with dosage form, strengths and defaults | Subtitle |
| ENDO_MEDICATIONS_MASTER_NAME | Medication | Add button / dialog |
| ENDO_MEDICATIONS_COLUMN_GENERIC_NAME | Generic name | Column |
| ENDO_MEDICATIONS_COLUMN_DOSAGE_FORM | Dosage form | Column |
| ENDO_MEDICATIONS_COLUMN_STRENGTHS | Strengths | Column |
| ENDO_MEDICATIONS_COLUMN_DEFAULT_DOSAGE | Default dosage | Column |
| ENDO_MEDICATIONS_COLUMN_DEFAULT_DURATION | Default duration | Column |
| ENDO_MEDICATIONS_COLUMN_APP_LABEL | App label | Column |
| ENDO_MEDICATIONS_COLUMN_DEFAULT_WHEN | Default When to take | Column |
| ENDO_MEDICATIONS_COLUMN_STATUS | Status | Column |
| ENDO_MEDICATIONS_NAME_LABEL | Medication | Field |
| ENDO_MEDICATIONS_NAME_PLACEHOLDER | e.g. Semaglutide | Placeholder |
| ENDO_MEDICATIONS_GENERIC_LABEL | Generic Name | Field |
| ENDO_MEDICATIONS_GENERIC_PLACEHOLDER | e.g. Semaglutide (GLP-1) | Placeholder |
| ENDO_MEDICATIONS_GENERIC_HELPER | Defaults to the medication name. | Helper (proposed) |
| ENDO_MEDICATIONS_FORM_LABEL | Dosage Form | Field |
| ENDO_MEDICATIONS_STRENGTHS_LABEL | Strengths (comma separated) | Field |
| ENDO_MEDICATIONS_STRENGTHS_PLACEHOLDER | e.g. 0.25 mg, 0.5 mg, 1.0 mg | Placeholder |
| ENDO_MEDICATIONS_DEFAULT_DOSAGE_LABEL | Default Dosage | Field |
| ENDO_MEDICATIONS_DEFAULT_DURATION_LABEL | Default Duration | Field |
| ENDO_MEDICATIONS_APP_LABEL_LABEL | App Label | Field |
| ENDO_MEDICATIONS_APP_LABEL_PLACEHOLDER | e.g. Weekly injection, Tablet | Placeholder |
| ENDO_MEDICATIONS_APP_LABEL_HELPER | If blank, the app builds it from the dosage form and the default dosage. | Helper (proposed) |
| ENDO_MEDICATIONS_DEFAULT_WHEN_LABEL | Default When to Take | Field |
| ENDO_MEDICATIONS_STATUS_LABEL | Status | Field |
| ENDO_MEDICATIONS_STATUS_ACTIVE | Active | Option / badge |
| ENDO_MEDICATIONS_STATUS_INACTIVE | Inactive | Option / badge |
| ENDO_MEDICATIONS_STATUS_HELPER | An inactive medication stays in existing dose histories but cannot be prescribed again. | Helper |
| ENDO_MEDICATIONS_NAME_REQUIRED_ERROR | Medication is required. | Error (proposed) |
| ENDO_MEDICATIONS_NAME_MAX_ERROR | Medication can be at most 100 characters. | Error (proposed) |
| ENDO_MEDICATIONS_FORM_REQUIRED_ERROR | Choose a dosage form. | Error (proposed) |
| ENDO_MEDICATIONS_STRENGTHS_REQUIRED_ERROR | Add at least one strength. | Error (proposed) |
| ENDO_MEDICATIONS_STRENGTHS_DUPLICATE_ERROR | Each strength can be listed only once. | Error (proposed) |
| ENDO_MEDICATIONS_APP_LABEL_MAX_ERROR | App label can be at most 30 characters. | Error (proposed) |
| ENDO_MEDICATIONS_DEFAULT_WHEN_REQUIRED_ERROR | Choose when to take it. | Error (proposed) |
| ENDO_MEDICATIONS_WHEN_AFTER_FOOD | After food | Option (shared with END-014) |
| ENDO_MEDICATIONS_WHEN_BEFORE_FOOD | Before food | Option |
| ENDO_MEDICATIONS_WHEN_WITH_FOOD | With food | Option |
| ENDO_MEDICATIONS_WHEN_EMPTY_STOMACH | Empty stomach | Option |
| ENDO_MEDICATIONS_WHEN_AT_BEDTIME | At bedtime | Option |
| ENDO_MEDICATIONS_WHEN_ANY_TIME | Any time | Option |
| ENDO_MEDICATIONS_USED_IN_NOTE | Used in the prescription table (Prescribe & titrate) | Footer (proposed, OD-new-1) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-006-01 | Component | P1 | Seed loaded | Open | Subtitle, 9 columns, 7 seed rows incl. Semaglutide | AC-1, AC-11 |
| TC-END-006-02 | Unit | P0 | Validator | Name 100 chars / 101 chars / '' | Accept / error / required | AC-2 |
| TC-END-006-03 | API | P0 | 'Semaglutide' exists | Add 'semaglutide' | Duplicate message | AC-2 |
| TC-END-006-04 | API | P1 | Dialog | Save 'Orlistat' with blank Generic name | Generic name stored 'Orlistat' | AC-3 |
| TC-END-006-05 | Component | P0 | Dialog | Save without Dosage form | 'Choose a dosage form.'; archived forms not in dropdown | AC-4 |
| TC-END-006-06 | Unit | P0 | Strength parser | '0.25 mg, 0.5 mg, 1.0 mg' / '0.25 mg,, 0.5 mg' / '0.5 mg, 0.5 MG' / '' | 3 / 2 / duplicate error / at-least-one error | AC-5 |
| TC-END-006-07 | Component | P1 | Dialog | Clear default dosage and duration, save | Saved with empty defaults | AC-6 |
| TC-END-006-08 | Unit | P1 | App label | 30 / 31 chars | Accept / error | AC-7 |
| TC-END-006-09 | Component | P0 | New medication | Save without Default When to Take | Required error; legacy record without value opens and saves other fields | AC-8 |
| TC-END-006-10 | E2E | P0 | 'Orlistat' set Inactive; patient has Orlistat history | Open Prescribe dropdown; open dose history | Not listed for new rows; history still shows Orlistat; direct API issue rejected | AC-9 |
| TC-END-006-11 | API | P1 | Strength removed that is in history | Edit | History text unchanged | AC-10 |
| TC-END-006-12 | Authz | P0 | Dietitian | POST medication | 403 | AC-1 |
| TC-END-006-LBL | Component | P1 | Labels | Label check | Pass | all |
