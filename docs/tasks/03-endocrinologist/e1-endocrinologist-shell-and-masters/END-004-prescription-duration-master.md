# END-004 — Prescription Duration master

| Field | Value |
| ----- | ----- |
| Epic | E1 Endocrinologist shell and masters |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | END-002 |
| Depends on | END-002, END-029 |
| FRD reference | Endocrinologist.txt 9.5 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Endpoints exist: `portal.masters.durations/add_duration/delete_duration`. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Progress (2026-12-15)** — Built `/endocrinologist/prescription-duration` (`DurationMasterScreen`, routes `GET/POST /api/masters/durations` and `POST /api/masters/durations/delete`). Subtitle, columns ID, Number, Period and Last updated, "+ Add Prescription Duration"; the number must be a whole number from 1 to 10000 (the ERP's limit; the task says 1 or more) and Period is Hour, Day, Week or Month, both required with inline errors and nothing sent when wrong; the ID preview ("ID: 3 Day") shows before saving; a duplicate shows on the Number field (the ERP decides, so "03 Day" counts as "3 Day" because the number is sent as 3). **Differences:** the ERP cannot edit a duration at all, so an existing row opens read only with Delete and the note "A duration can't be changed. Delete it and add a new one." (the task's "edit unused, archive used" is not possible; Save on that dialog just closes it); a duration in use cannot be deleted and the message says so (no archive exists). Tests TC-END-004-01 to 08. Not checked in a browser or against the real ERP.

**Description** — Master of prescription durations. ID is generated as '<Number> <Period>' (for example '3 Day'). Used for Default duration and the Duration dropdown, and by end-date calculation (END-016).

**Scope** — In: list columns ID, Number, Period; dialog Number and Period; generated ID; unique Number+Period. Out: calculation (END-016).

**Acceptance criteria**
- AC-1 Given the screen, Then subtitle 'How long — number + period', columns ID, Number, Period, button '+ Add Prescription Duration'.
- AC-2 Given Number is empty, 0, negative, decimal (1.5) or text, When Save is pressed, Then an inline error appears ('Whole number, 1 or more' rule); 1 and 365 are accepted.
- AC-3 Given Period, Then the dropdown offers exactly Hour, Day, Week, Month and is mandatory.
- AC-4 Given Number 3 and Period Day, When saved, Then the ID is '3 Day' (read-only preview in the dialog before save).
- AC-5 Given '3 Day' exists, When '3' + 'Day' is added again, Then the duplicate message 'A record with this name already exists.' appears; '3 Week' and '03 Day' (normalised to 3) behave as distinct / duplicate respectively.
- AC-6 Given a duration is used by issued prescriptions, When the user edits Number or Period, Then the edit is refused (history would change) and Archive is offered; unused records can be edited (OD-new: FRD silent on editing in-use durations; proposal).
- AC-7 Given '1 Hour', Then it is listed and selectable; its end-date effect is defined in END-016.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications n/a  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_DURATION_TITLE | Prescription duration | Title |
| ENDO_DURATION_SUBTITLE | How long — number + period | Subtitle |
| ENDO_DURATION_MASTER_NAME | Prescription Duration | Add button / dialog |
| ENDO_DURATION_COLUMN_NUMBER | Number | Column |
| ENDO_DURATION_COLUMN_PERIOD | Period | Column |
| ENDO_DURATION_NUMBER_LABEL | Number | Field |
| ENDO_DURATION_PERIOD_LABEL | Period | Field |
| ENDO_DURATION_PERIOD_HOUR | Hour | Option |
| ENDO_DURATION_PERIOD_DAY | Day | Option |
| ENDO_DURATION_PERIOD_WEEK | Week | Option |
| ENDO_DURATION_PERIOD_MONTH | Month | Option |
| ENDO_DURATION_ID_PREVIEW_LABEL | ID | Read-only preview (proposed) |
| ENDO_DURATION_NUMBER_ERROR | Enter a whole number, 1 or more. | Inline error (proposed) |
| ENDO_DURATION_PERIOD_REQUIRED_ERROR | Choose a period. | Inline error (proposed) |
| ENDO_DURATION_IN_USE_EDIT_ERROR | This duration is used in prescriptions and can't be changed. Archive it instead. | Edit refusal (proposed) |
| ENDO_DURATION_USED_IN_NOTE | Used in prescription durations and default durations | Footer (proposed, OD-new-1) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-004-01 | Component | P1 | Screen | Open | Subtitle/columns/button as AC-1 | AC-1 |
| TC-END-004-02 | Unit | P0 | Validator | Number '', 0, -1, 1.5, 'abc', 1, 365 | Errors for first five; 1 and 365 valid | AC-2 |
| TC-END-004-03 | Component | P1 | Dialog | Open Period | Exactly Hour, Day, Week, Month; empty -> required error | AC-3 |
| TC-END-004-04 | Component | P1 | Dialog | Number 3, Period Day | Preview '3 Day'; saved row ID '3 Day' | AC-4 |
| TC-END-004-05 | API | P0 | '3 Day' exists | Add 3+Day, 03+Day, 3+Week | First two duplicate error; third saved | AC-5 |
| TC-END-004-06 | API | P1 | '1 Month' in issued RX | Edit to 2 Month | Refused with in-use message; Archive offered | AC-6 |
| TC-END-004-07 | Component | P2 | '1 Hour' | Add and view | Saved; appears in Duration dropdown | AC-7 |
| TC-END-004-08 | Authz | P0 | Trainer session | POST duration | 403 | AC-1 |
| TC-END-004-LBL | Component | P1 | Labels | Label check | Pass | all |
