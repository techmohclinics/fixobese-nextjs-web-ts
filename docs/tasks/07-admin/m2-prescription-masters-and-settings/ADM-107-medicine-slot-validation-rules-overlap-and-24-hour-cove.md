# ADM-107 — Medicine slot validation rules (overlap and 24-hour coverage)

| Field | Value |
| ----- | ----- |
| Epic | Prescription masters and medication settings |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Task (pure logic and unit tests) |
| Priority | P1 |
| Initial status | CANCELLED |
| Blocked by | none (pure logic) |
| Depends on | none |
| FRD reference | FRD_Fixobese_Admin_Medicines_Dose_Titration_docx.txt 5.3 (Validations) |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — A dependency-free validator `validateMedicineSlots(slots)` returning error codes (no UI text) for the Medicine slots table: Slot mandatory, maximum 20 characters, unique; From and To mandatory HH:MM; windows cannot overlap; together the windows must cover all 24 hours; Meal mandatory (breakfast, lunch, evening snack, dinner). A window may cross midnight (for example Night 20:00 - 04:59, as used in SHR-009). Used by ADM-108 and as the oracle for the slot-to-time mapping in END-005. Open question 6: the FRD gives example windows only for Morning (05:00 - 11:59); the Meal word list is closed per FRD but is it editable text or a dropdown? Treated as the four values listed.

**Scope** — In: validator, midnight-crossing windows, coverage and overlap checks, unit tests with a table. Out: UI, persistence.

**Acceptance criteria**
- AC-1 Given a Slot name of 21 characters, Then the code SLOT_NAME_TOO_LONG is returned; 20 characters is accepted; an empty name returns SLOT_NAME_REQUIRED; a duplicate (case-insensitive) returns SLOT_NAME_DUPLICATE.
- AC-2 Given From or To empty or not HH:MM (for example 24:00 or 9:5), Then SLOT_TIME_REQUIRED or SLOT_TIME_INVALID is returned for that row.
- AC-3 Given Morning 05:00 - 11:59 and Afternoon 11:00 - 16:59, Then SLOT_OVERLAP is returned for both rows.
- AC-4 Given windows that leave 17:00 - 17:59 uncovered, Then SLOTS_NOT_COVERING_24H is returned naming the gap; given a set that covers 00:00 - 23:59 exactly, including a window that crosses midnight (Night 20:00 - 04:59), Then no error.
- AC-5 Given Meal empty, Then SLOT_MEAL_REQUIRED; given a meal outside the allowed list, Then SLOT_MEAL_INVALID.
- AC-6 Given any input, Then the function is pure, uses no clock or locale, and returns all errors at once keyed by row and field.

**Checklist** — [ ] Dev  [ ] Labels (returns codes; labels are in ADM-108)  [ ] Authorization (n/a)  [ ] Audit (n/a)  [ ] Notifications (n/a)  [ ] API adapter (n/a)  [ ] Accessibility (n/a)  [ ] Responsive (n/a)  [ ] Tests written  [ ] Docs (rule table)

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-107-01 | Unit | P0 | Table of slot sets | Names of 20/21 chars, empty, duplicate Morning/morning | Codes as in AC-1 | AC-1 |
| TC-ADM-107-02 | Unit | P0 | Times | '24:00', '9:5', '', '09:00' | Invalid, invalid, required, ok | AC-2 |
| TC-ADM-107-03 | Unit | P0 | Overlapping windows | 05:00-11:59 and 11:00-16:59 | SLOT_OVERLAP on both rows | AC-3 |
| TC-ADM-107-04 | Unit | P0 | Gap and full coverage incl. midnight crossing | Evaluate both sets | Gap reported; full set valid | AC-4 |
| TC-ADM-107-05 | Unit | P1 | Meal values | Empty; 'supper' | SLOT_MEAL_REQUIRED; SLOT_MEAL_INVALID | AC-5 |
| TC-ADM-107-06 | Unit | P1 | Same input twice; TZ=UTC and Asia/Kolkata | Run | Identical output; all errors at once | AC-6 |
| TC-ADM-107-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |
