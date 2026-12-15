# END-007 — Lab Tests master

| Field | Value |
| ----- | ----- |
| Epic | E1 Endocrinologist shell and masters |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | END-002 |
| Depends on | END-002, END-029 |
| FRD reference | Endocrinologist.txt 9.6, 4.6 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Endpoints exist: `portal.masters.lab_tests/lab_test_options/save_lab_test/delete_lab_test`. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Progress (2026-12-15)** — Built `/endocrinologist/lab-tests`: list (name, unit, normal range, OASIS field, status), dialog with name, unit (typed, with the units already in use suggested; the ERP adds a new one), normal range, OASIS field (the ERP's list; a field another test uses shows as "hba1c (mapped to HbA1c)" and cannot be chosen) and Status. The ERP checks the name, the field and the unit again. **Not built:** the "changing this mapping changes how existing lab values feed the score" confirmation (AC-6), and the OASIS list does not include a "—" row: the empty choice is the placeholder "Select". Tests in `src/components/masters/records-masters.test.tsx` and `src/lib/masters/records-routes.test.ts`. Not checked in a browser or against the real ERP.

**Description** — Master of lab values the clinic enters. A lab test mapped to an OASIS field feeds step 7 of the obesity score; each OASIS field can be mapped to only one lab test.

**Scope** — In: list (ID, Unit, Normal range, OASIS field), dialog, mapping uniqueness, option disabling. Out: entering lab values (Admin), score calculation (backend).

**Acceptance criteria**
- AC-1 Given the screen, Then subtitle 'Lab values the clinic enters; those mapped to an OASIS field feed step 7 of the score', columns ID, Unit, Normal range, OASIS field, button '+ Add Lab Test'.
- AC-2 Given Lab Test (name), When empty Then required error; duplicate 'HbA1c' (case-insensitive) shows 'A record with this name already exists.'
- AC-3 Given Unit, Then mandatory (examples '%', 'mg/dL'); Normal Range optional display text (examples '< 5.7', 'M < 40 · F < 30') stored as typed.
- AC-4 Given the OASIS Field dropdown, Then options are exactly: —, hba1c, fasting_glucose, fasting_insulin, alt, tg, hdl, crp, tsh, uric_acid, egfr; default '—' (not mapped); optional.
- AC-5 Given 'hba1c' is mapped to 'HbA1c', When another test is edited, Then 'hba1c' is disabled/marked 'Mapped to HbA1c'; if a replayed request maps it anyway the server rejects it and the dialog shows 'This OASIS field is already mapped to {test}.'
- AC-6 Given a test mapped to hba1c, When the user changes it to '—' or another field, Then a confirmation 'Changing this mapping changes how existing lab values feed the OASIS score.' is shown before saving (proposed; OD-new-7 whether remap is allowed when values exist).
- AC-7 Given a lab test has recorded values, When delete is attempted, Then it is treated as in use (Archive per END-002).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications (n/a)  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_LABTESTS_TITLE | Lab tests | Title |
| ENDO_LABTESTS_SUBTITLE | Lab values the clinic enters; those mapped to an OASIS field feed step 7 of the score | Subtitle |
| ENDO_LABTESTS_MASTER_NAME | Lab Test | Add button / dialog |
| ENDO_LABTESTS_COLUMN_UNIT | Unit | Column |
| ENDO_LABTESTS_COLUMN_NORMAL_RANGE | Normal range | Column |
| ENDO_LABTESTS_COLUMN_OASIS_FIELD | OASIS field | Column |
| ENDO_LABTESTS_NAME_LABEL | Lab Test | Field |
| ENDO_LABTESTS_NAME_PLACEHOLDER | e.g. HbA1c | Placeholder |
| ENDO_LABTESTS_UNIT_LABEL | Unit | Field |
| ENDO_LABTESTS_UNIT_PLACEHOLDER | e.g. %, mg/dL | Placeholder |
| ENDO_LABTESTS_RANGE_LABEL | Normal Range | Field |
| ENDO_LABTESTS_RANGE_PLACEHOLDER | e.g. < 5.7 or M < 40 · F < 30 | Placeholder |
| ENDO_LABTESTS_OASIS_LABEL | OASIS Field | Field |
| ENDO_LABTESTS_OASIS_NONE | — | Option (not mapped) |
| ENDO_LABTESTS_OASIS_MAPPED_TO | Mapped to {test} | Disabled option hint (proposed) |
| ENDO_LABTESTS_NAME_REQUIRED_ERROR | Lab test is required. | Error (proposed) |
| ENDO_LABTESTS_UNIT_REQUIRED_ERROR | Unit is required. | Error (proposed) |
| ENDO_LABTESTS_OASIS_TAKEN_ERROR | This OASIS field is already mapped to {test}. | Error (proposed) |
| ENDO_LABTESTS_REMAP_CONFIRM | Changing this mapping changes how existing lab values feed the OASIS score. | Confirmation (proposed) |
| ENDO_LABTESTS_USED_IN_NOTE | Used in Records entry and the OASIS score (step 7) | Footer (proposed, OD-new-1) |

The OASIS field option values `hba1c` ... `egfr` are data codes rendered as stored. If product wants friendly names, add `ENDO_LABTESTS_OASIS_OPTION_<CODE>` keys (OD-new-7b).

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-007-01 | Component | P1 | Screen | Open | Subtitle, 4 columns, button | AC-1 |
| TC-END-007-02 | API | P0 | 'HbA1c' exists | Add 'hba1c' | Duplicate message | AC-2 |
| TC-END-007-03 | Component | P1 | Dialog | Save without Unit; with unit and no range | Unit error; second saves | AC-3 |
| TC-END-007-04 | Component | P0 | Dialog | Open OASIS dropdown | 11 options exactly in order, '—' default | AC-4 |
| TC-END-007-05 | API | P0 | hba1c mapped to HbA1c | Map hba1c to 'Fasting insulin test' via API replay | Rejected; message names HbA1c; UI option disabled | AC-5 |
| TC-END-007-06 | Component | P1 | Mapped test | Change mapping | Confirmation shown; cancel keeps old | AC-6 |
| TC-END-007-07 | API | P1 | Test with values | Delete | Refused, Archive offered | AC-7 |
| TC-END-007-08 | Authz | P0 | Dietitian | POST lab test | 403 | AC-1 |
| TC-END-007-LBL | Component | P1 | Labels | Label check | Pass | all |
