# END-005 — Prescription Dosage master

| Field | Value |
| ----- | ----- |
| Epic | E1 Endocrinologist shell and masters |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | END-002; read access to the Medicine slots master (Super-admin owned, external) |
| Depends on | END-002, END-029 |
| FRD reference | Endocrinologist.txt 9.4, 6.2 (Dosage, Weekly day), 6.6 (PDF times) |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Endpoints exist: `portal.masters.dosages/save_dosage/delete_dosage`. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Progress (2026-12-15)** — Built `/endocrinologist/prescription-dosage` on a new `MasterPage` (the framework extension for records with more fields): list (Dosage, Per day, Times, App label, Weekly), dialog with name, app label (required, 30 characters), Weekly checkbox and the time rows (Strength a number above 0 up to 1000, Time HH:MM from 00:00 to 23:59, no duplicate time, one row minimum, 24 maximum, "Per day" follows the rows). The "Medicine slot" shown for a saved row is the ERP's own value; it is not computed in the browser, so a new or changed time shows no slot until saved (AC-8, AC-10 differ: no live slot preview, and no block when a slot is missing). The strength column is a number (the ERP takes a number, so "1 tablet" text is not possible). Tests in `src/components/masters/records-masters.test.tsx` and `src/lib/masters/records-routes.test.ts`. Not checked in a browser or against the real ERP.

**Description** — Master of dosage frequencies (BID, 1-0-1, Once Weekly, TID...). Each dosage has a child table of strength + time rows ('Per day' = number of rows), an App label shown in the patient app, a Weekly flag that makes the prescription table ask for a weekly day, and a read-only Medicine slot per time row computed from the Super-admin Medicine slots master. The times print on the prescription PDF (BID -> 09:00, 21:00) and decide which slot the patient sees.

**Scope** — In: list (columns ID, Dosage, Per day, Times), dialog, child table with Add Row and ✕, slot preview, uniqueness, weekly flag. Out: editing Medicine slots (Super-admin), prescription use (END-014).

**Acceptance criteria**
- AC-1 Given the screen, Then subtitle 'How often — each dosage has its strength and time rows', columns ID, Dosage, Per day, Times (for example '09:00, 21:00'), button '+ Add Prescription Dosage'.
- AC-2 Given the dialog, When Dosage (name) is empty, Then Save shows the required error; when the name already exists Then 'A record with this name already exists.'
- AC-3 Given the child table, Then columns are No. (auto-numbered), Strength, Time (HH:MM); a new dialog starts with one empty row; 'Add Row' appends a row; ✕ removes it; the last remaining row cannot be removed (✕ disabled) and saving with zero rows is impossible ('At least one row').
- AC-4 Given a row with empty Strength, When Save is pressed, Then that row shows 'Strength is mandatory.' and the dialog stays open; Time must be a valid 24-hour HH:MM (00:00 to 23:59; 24:00 and 9:5 rejected).
- AC-5 Given 2 rows (09:00, 21:00), Then 'Per day' shows 2 live while editing and the list shows 2 and '09:00, 21:00'; BID gives 2 per day, TID (09:00, 14:00, 21:00) gives 3.
- AC-6 Given App Label is empty, When Save is pressed, Then the error shows; a 30-character label is accepted, 31 is rejected; example values 'Twice daily', '3 times a day', 'Once weekly'.
- AC-7 Given the Weekly checkbox is ticked, Then the prescription table asks for Weekly day for this dosage (verified in END-014); default unticked.
- AC-8 Given each time row, Then a read-only 'Medicine slot' text such as '09:00 → Morning', '21:00 → Night' is shown beside it, computed from the Medicine slots master windows (for example Morning 05:00 – 11:59, Night 20:00 – 04:59 wraps midnight); 23:30 and 02:00 both map to Night; a time that falls in no window shows 'No slot for this time' and blocks save (proposed).
- AC-9 Given a dosage is used by issued prescriptions, When it is edited (rows, times, weekly flag), Then previously issued prescriptions and dose steps keep their original snapshot (open question OD-new-6) and the edit is audited; deletion follows END-002 (Archive when in use).
- AC-10 Given the Medicine slots master cannot be read, When the dialog opens, Then the slot preview shows an unavailable state and Save is blocked with a retry message (never saves a dosage without a verified slot).

**Open questions** — OD-new-5a: strength column format on a dosage row (for example '1 tablet', '0.5 ml') and max length are not in the FRD; proposal free text <=30 characters. OD-new-5b: whether duplicate times in one dosage are allowed; proposal reject. OD-new-6: issued prescription lines must snapshot dosage times/label so master edits never rewrite history (needs ERPNext confirmation).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications (n/a)  [ ] API adapter (dosage + slots read)  [ ] Accessibility (child table labelled, add/remove announced)  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_DOSAGE_TITLE | Prescription dosage | Title |
| ENDO_DOSAGE_SUBTITLE | How often — each dosage has its strength and time rows | Subtitle |
| ENDO_DOSAGE_MASTER_NAME | Prescription Dosage | Add button / dialog |
| ENDO_DOSAGE_COLUMN_NAME | Dosage | Column |
| ENDO_DOSAGE_COLUMN_PER_DAY | Per day | Column |
| ENDO_DOSAGE_COLUMN_TIMES | Times | Column |
| ENDO_DOSAGE_NAME_LABEL | Dosage | Field |
| ENDO_DOSAGE_NAME_PLACEHOLDER | e.g. BID, 1-0-1, Once Weekly | Placeholder (proposed) |
| ENDO_DOSAGE_ROWS_TITLE | Dosage Strength & Time | Child table title |
| ENDO_DOSAGE_ROW_NO_COLUMN | No. | Child column |
| ENDO_DOSAGE_ROW_STRENGTH_COLUMN | Strength | Child column |
| ENDO_DOSAGE_ROW_TIME_COLUMN | Time (HH:MM) | Child column |
| ENDO_DOSAGE_ROW_SLOT_COLUMN | Medicine slot | Read-only column |
| ENDO_DOSAGE_ROW_SLOT_VALUE | {time} → {slot} | Read-only value ('09:00 → Morning') |
| ENDO_DOSAGE_ROW_SLOT_NONE | No slot for this time | Slot not found (proposed) |
| ENDO_DOSAGE_ROW_SLOT_UNAVAILABLE | Medicine slots can't be loaded. Try again. | Slots read failure (proposed) |
| ENDO_DOSAGE_ADD_ROW_BUTTON | Add Row | Child table |
| ENDO_DOSAGE_REMOVE_ROW_ARIA | Remove row {number} | ✕ |
| ENDO_DOSAGE_PER_DAY_LABEL | Per day | Read-only count in dialog |
| ENDO_DOSAGE_APP_LABEL_LABEL | App Label | Field |
| ENDO_DOSAGE_APP_LABEL_PLACEHOLDER | e.g. Twice daily | Placeholder (proposed) |
| ENDO_DOSAGE_WEEKLY_LABEL | Weekly | Checkbox |
| ENDO_DOSAGE_NAME_REQUIRED_ERROR | Dosage is required. | Inline (proposed) |
| ENDO_DOSAGE_ROWS_MIN_ERROR | Add at least one row. | Inline (proposed) |
| ENDO_DOSAGE_STRENGTH_REQUIRED_ERROR | Strength is mandatory. | Row error |
| ENDO_DOSAGE_TIME_INVALID_ERROR | Enter a time as HH:MM (24-hour). | Row error (proposed) |
| ENDO_DOSAGE_APP_LABEL_REQUIRED_ERROR | App label is required. | Inline (proposed) |
| ENDO_DOSAGE_APP_LABEL_MAX_ERROR | App label can be at most 30 characters. | Inline (proposed) |
| ENDO_DOSAGE_USED_IN_NOTE | Used in the prescription table and the prescription PDF | Footer (proposed, OD-new-1) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-005-01 | Component | P1 | Seeded BID, TID | Open list | Columns; BID Per day 2 Times '09:00, 21:00'; TID 3 | AC-1, AC-5 |
| TC-END-005-02 | API | P0 | 'BID' exists | Add 'bid' | Duplicate message | AC-2 |
| TC-END-005-03 | Component | P0 | Dialog | Remove until 1 row; click ✕ | ✕ disabled on last row; Save with 0 rows impossible | AC-3 |
| TC-END-005-04 | Unit | P0 | Time validator | '00:00','23:59','24:00','9:5','09:60','' | Valid, valid, error, error, error, error | AC-4 |
| TC-END-005-05 | Component | P0 | Row with empty Strength | Save | 'Strength is mandatory.' on that row; dialog open | AC-4 |
| TC-END-005-06 | Component | P1 | Add 3 rows | Observe Per day | Updates 1 -> 2 -> 3 live | AC-5 |
| TC-END-005-07 | Unit | P0 | App label | 30 chars / 31 chars / empty | Accept / error / required error | AC-6 |
| TC-END-005-08 | Component | P1 | Weekly ticked on 'Once Weekly' | Save, reopen | Weekly persisted | AC-7 |
| TC-END-005-09 | Unit | P0 | Slots Morning 05:00–11:59, Night 20:00–04:59 | Map 09:00, 21:00, 23:30, 02:00, 04:59, 05:00, 12:30 | Morning, Night, Night, Night, Night, Morning, 'No slot' if undefined | AC-8 |
| TC-END-005-10 | API | P0 | Dosage used in RX-2026-0003 | Edit times then open that RX dose history | Old step still shows original times; audit row exists | AC-9 |
| TC-END-005-11 | Component | P1 | Slots API 500 | Open dialog | Unavailable message, Save disabled | AC-10 |
| TC-END-005-12 | A11y | P2 | Child table | Keyboard add/remove row | Focus moves to new row; removal announced | AC-3 |
| TC-END-005-LBL | Component | P1 | Labels | Label check | Pass | all |
