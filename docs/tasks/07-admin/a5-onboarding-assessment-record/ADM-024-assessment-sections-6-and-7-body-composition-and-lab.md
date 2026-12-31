# ADM-024 — Assessment sections 6 and 7: Body composition and Lab results

| Field | Value |
| ----- | ----- |
| Epic | A5 Onboarding assessment record (OASIS, 7 steps) |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (the 'Measured on' date and lab ranges are Open questions, not blockers) |
| Depends on | ADM-020, ADM-027, SHR-005, SHR-011 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 5.7 Body Composition, 5.8 Lab Results; ERP guide 'Body composition and lab values' (portal.assessment.save) |

**ERP guide v2 (2026-12-15)** — `portal.assessment.save` rules changed in guide v2: a save does not submit; use `portal.assessment.submit` for "Submit for the patient". CONFLICT also covers a token from before a re-take submit.

**Description** — Clinic-only sections, not shown in the app. Section 6 'Body composition (Fittr report)': Body fat percentage (%), Visceral fat level (1–59), Trunk fat mass (kg), Trunk muscle-to-fat ratio, Skeletal muscle mass (kg) with SMI calculated automatically from the height of section 1, Protein percentage (%), Water percentage (%). ERP: these are section-6 `answers` (`body_fat`, `visceral_fat`, `trunk_fat`, `trunk_muscle_fat_ratio`, `skeletal_muscle`, `protein`, `water`); `derived.smi` is computed by the server. Section 7 'Metabolic lab results': HbA1c (%), Fasting plasma glucose (mg/dL), Fasting insulin (μIU/mL) with HOMA-IR calculated automatically (`derived.homa_ir`), ALT / SGPT (U/L), Triglycerides (mg/dL), HDL cholesterol (mg/dL), hsCRP (mg/L), TSH (mIU/L), Uric acid (mg/dL), eGFR (mL/min/1.73m²). All fields optional ('Leave blank if the test was not done'); the section counts towards the score once at least one value is entered; values are typed by staff and uploaded report PDFs are not read automatically. ERP rules: labs are sent as `labs` {code: number|null} with `labs_measured_on` (default today; refused when in the future or before birth; 'This day's value can't be changed here.'), need `lab_value.record` (otherwise 403 FORBIDDEN), a lab with `label: null` is not set up (save refuses) and an `active: false` lab accepts no new value (only clearing). The FRD has no 'Measured on' date: add a date field defaulting to today (Open question 1). Open question 2: are the FRD ranges (visceral fat 1–59) the same as the ERP question ranges (ERP wins).

**Scope** — In: both tabs' fields with units, auto-calculated SMI and HOMA-IR display, measured-on date, inactive/not-set-up lab handling, capability gating of labs. Out: Display of lab trends (SHR-005), save (ADM-026). Overlap: the stand-alone 'Record lab values' form and body-fat / muscle-mass reading are ADM-123 and ADM-124 (other FRD); both write through the same `portal.assessment.save` `labs` field, so they must share one adapter with this task.

**Acceptance criteria**
- AC-1 Given section 6, When rendered, Then the seven body-composition fields appear with their units and the helper that blank means not done; skeletal muscle shows the calculated SMI (server `derived.smi`) read-only.
- AC-2 Given section 7, When rendered, Then the ten lab fields appear with their units; HOMA-IR is shown read-only from `derived.homa_ir` once glucose and insulin are present.
- AC-3 Given the user holds `assessment.edit` but not `lab_value.record`, When section 7 renders, Then the lab fields are read-only (a write would be refused with 403 FORBIDDEN).
- AC-4 Given a lab with `label: null` or `active: false`, When rendered, Then a not-set-up lab is not shown and an inactive lab is read-only with only a Clear action.
- AC-5 Given 'Measured on' is empty, When saved, Then today (clinic date) is sent; a future date or a date before the birth date shows the ERP error on the date field.
- AC-6 Given at least one value in a section is entered and saved, When the page reloads, Then that section counts toward the score and the tab dot reflects `complete`.
- AC-7 Given an out-of-range value, When the ERP answers with a field error, Then the message appears on the field without losing other entries (all-or-nothing save).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_OASIS_S6_TAB | 6 Body composition | Tab |
| ADMIN_OASIS_S6_SECTION_NAME | Clinic only | Section name |
| ADMIN_OASIS_S6_DOMAIN_NAME | Body composition (Fittr report) | Domain name |
| ADMIN_OASIS_S6_HELPER | Entered by the clinic from the patient's Fittr report. All fields are optional. Leave blank if the test was not done. | Section helper |
| ADMIN_OASIS_BODY_FAT_LABEL | Body fat percentage (%) | Field |
| ADMIN_OASIS_VISCERAL_FAT_LABEL | Visceral fat level (1–59) | Field |
| ADMIN_OASIS_TRUNK_FAT_LABEL | Trunk fat mass (kg) | Field |
| ADMIN_OASIS_TRUNK_RATIO_LABEL | Trunk muscle-to-fat ratio | Field |
| ADMIN_OASIS_SKELETAL_MUSCLE_LABEL | Skeletal muscle mass (kg) | Field |
| ADMIN_OASIS_SMI_LABEL | SMI (calculated from height) | Calculated |
| ADMIN_OASIS_PROTEIN_LABEL | Protein percentage (%) | Field |
| ADMIN_OASIS_WATER_LABEL | Water percentage (%) | Field |
| ADMIN_OASIS_S7_TAB | 7 Lab results | Tab |
| ADMIN_OASIS_S7_DOMAIN_NAME | Metabolic lab results | Domain name |
| ADMIN_OASIS_S7_HELPER | Entered by the clinic from the patient's lab report. All fields are optional. Values are typed in by staff; uploaded report PDFs are not read automatically. | Section helper |
| ADMIN_OASIS_LAB_HBA1C_LABEL | HbA1c (%) | Field |
| ADMIN_OASIS_LAB_GLUCOSE_LABEL | Fasting plasma glucose (mg/dL) | Field |
| ADMIN_OASIS_LAB_INSULIN_LABEL | Fasting insulin (μIU/mL) | Field |
| ADMIN_OASIS_HOMA_IR_LABEL | HOMA-IR (calculated) | Calculated |
| ADMIN_OASIS_LAB_ALT_LABEL | ALT / SGPT (U/L) | Field |
| ADMIN_OASIS_LAB_TRIGLYCERIDES_LABEL | Triglycerides (mg/dL) | Field |
| ADMIN_OASIS_LAB_HDL_LABEL | HDL cholesterol (mg/dL) | Field |
| ADMIN_OASIS_LAB_HSCRP_LABEL | hsCRP (mg/L) | Field |
| ADMIN_OASIS_LAB_TSH_LABEL | TSH (mIU/L) | Field |
| ADMIN_OASIS_LAB_URIC_ACID_LABEL | Uric acid (mg/dL) | Field |
| ADMIN_OASIS_LAB_EGFR_LABEL | eGFR (mL/min/1.73m²) | Field |
| ADMIN_OASIS_LABS_MEASURED_ON_LABEL | Measured on | Date field (proposed) |
| ADMIN_OASIS_LABS_READ_ONLY_HELPER | You do not have permission to enter lab values. | Read-only note |
| ADMIN_OASIS_LAB_CLEAR_BUTTON | Clear value | Inactive lab action |
| ADMIN_OASIS_LAB_INACTIVE_HELPER | This lab is no longer in use. You can only clear its value. | Inactive lab note |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-024-01 | Component | P0 | get with derived.smi=7.2 | Render tab 6 | 7 fields; SMI read-only 7.2 | AC-1 |
| TC-ADM-024-02 | Component | P0 | glucose+insulin present | Render tab 7 | 10 fields; HOMA-IR read-only from server | AC-2 |
| TC-ADM-024-03 | Authz | P0 | assessment.edit, no lab_value.record | Open tab 7; POST labs | Read-only; 403 FORBIDDEN | AC-3 |
| TC-ADM-024-04 | Component | P1 | Labs: one label null, one active=false | Render | Null hidden; inactive read-only with Clear | AC-4 |
| TC-ADM-024-05 | API | P1 | No date; future date; pre-birth date | Save | Today sent; ERP errors on the date field | AC-5 |
| TC-ADM-024-06 | E2E | P1 | Enter HbA1c only | Save, reload | Section counts toward score; dot per `complete` | AC-6 |
| TC-ADM-024-07 | API | P1 | Mock 422 on one value | Save with other edits | Field error; nothing saved (all-or-nothing); entries kept | AC-7 |
| TC-ADM-024-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-15)** — Section 6 uses the question-driven editor (seven number fields from the ERP list) with the section helper and the SMI the ERP works out (`derived.smi`), read only. Section 7 is the new `AssessmentLabs`: one box per lab with its unit and normal range from `assessment.questions`, HOMA-IR from `derived.homa_ir`, a 'Measured on' date (empty = today, not after today), a lab with no test set up is hidden, an inactive lab is read only with a Clear button, and without `lab_value.record` the boxes are read only and the date is not drawn. The save sends `labs` (only changed boxes; empty = clear) and `labs_measured_on` only when a lab changed, and the ERP's field messages come back as fixed codes (not set up, no longer used, number, future date, before birth, day locked). The green dots come from the ERP's `complete`. AC-6 (counts toward the score) is the ERP's rule. ADM-123 and ADM-124 can reuse the same save route. Not checked in a browser.
