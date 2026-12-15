# ADM-108 — Medicine slots master: edit table and save (Super-admin)

| Field | Value |
| ----- | ----- |
| Epic | Prescription masters and medication settings |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | CANCELLED |
| Blocked by | ERP: no Medicine slots save endpoint (no ERP task id yet); ADM-106 |
| Depends on | ADM-106, ADM-107, FND-013, FND-015, FND-017 |
| FRD reference | FRD_Fixobese_Admin_Medicines_Dose_Titration_docx.txt 5.3, 6.2 |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Editing of the slots table by a holder of `masters.medicine_slots` (Business Admin by default). Rows can be edited in place (Slot, From, To, Meal, Order), validated with ADM-107 before and server-side after, and saved as one set because the windows must stay consistent. The change takes effect for all clinics and is audited (FRD 6.2: changes to Medicine slots). Server error codes are mapped to labels; success is shown only after the server confirms. A guard warns that issued prescriptions keep their dose steps and only the grouping in the app changes (confirm: Open question 7).

**Scope** — In: edit mode, inline errors, save with confirmation, concurrency (`modified` pattern assumed like other masters), audit expectation. Out: list (ADM-106), validator (ADM-107).

**Acceptance criteria**
- AC-1 Given the user presses Edit, Then rows become editable and Save stays disabled until a value changes.
- AC-2 Given invalid values, When Save is pressed, Then the ADM-107 codes are shown inline per row ('Windows can't overlap.', 'Together the windows must cover all 24 hours.', 'Slot name can be at most 20 characters.', 'Slot names must be unique.'), no request is sent and focus moves to the first invalid field.
- AC-3 Given valid values, When Save is pressed, Then the button shows a pending state and cannot be pressed twice; the success toast 'Medicine slots saved.' appears only after the server confirms and the list refreshes from the server.
- AC-4 Given the server answers 409 CONFLICT or a validation error, Then the form stays open with the user's values, the mapped message is shown and no success state is displayed.
- AC-5 Given a user without `masters.medicine_slots` (for example Clinic Admin), Then there is no Edit button and a direct save call is refused with 403.
- AC-6 Given a successful save, Then the server audit log has an entry with user, role, date, time, and the old and new values.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_SLOTS_EDIT_BUTTON | Edit | Button |
| ADMIN_SLOTS_SAVE_BUTTON | Save slots | Button |
| ADMIN_SLOTS_SAVED_TOAST | Medicine slots saved. | Toast |
| ADMIN_SLOTS_NAME_REQUIRED_ERROR | Enter a slot name. | Inline |
| ADMIN_SLOTS_NAME_MAX_ERROR | Slot name can be at most 20 characters. | Inline |
| ADMIN_SLOTS_NAME_DUPLICATE_ERROR | Slot names must be unique. | Inline |
| ADMIN_SLOTS_TIME_REQUIRED_ERROR | Enter the From and To times. | Inline |
| ADMIN_SLOTS_OVERLAP_ERROR | Windows can't overlap. | Inline |
| ADMIN_SLOTS_COVERAGE_ERROR | Together the windows must cover all 24 hours. | Inline |
| ADMIN_SLOTS_MEAL_REQUIRED_ERROR | Choose a meal. | Inline |
| ADMIN_SLOTS_CHANGE_NOTE | Issued prescriptions are not changed. Only the grouping in the app changes. | Helper (proposed) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-108-01 | Component | P1 | Stub data | Press Edit, change a value | Editable; Save enabled | AC-1 |
| TC-ADM-108-02 | Component | P0 | Overlap, gap, 21-char name, duplicate | Press Save | Inline errors; no request; focus on first | AC-2 |
| TC-ADM-108-03 | Component | P0 | Valid values; slow stub | Double-click Save | One request; toast after confirm; list reloaded | AC-3 |
| TC-ADM-108-04 | API | P0 | Stub returns 409 | Save | Form kept; mapped message; no toast | AC-4 |
| TC-ADM-108-05 | Authz | P0 | Clinic Admin | Open tab; call save | No Edit; 403 | AC-5 |
| TC-ADM-108-06 | API | P1 | Staging when available | Save then read audit | Audit entry with old/new values | AC-6 |
| TC-ADM-108-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |
