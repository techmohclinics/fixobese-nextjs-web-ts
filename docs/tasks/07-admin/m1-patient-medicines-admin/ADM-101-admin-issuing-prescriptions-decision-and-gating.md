# ADM-101 — Admin issuing prescriptions (decision and gating)

| Field | Value |
| ----- | ----- |
| Epic | Patient medicines (Admin view) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Task (decision) |
| Priority | P3 |
| Initial status | WAITING EXTERNAL |
| Blocked by | BA decision plus ERP: `prescription.issue` is held by the Endocrinologist only; `prescriptions.issue` refuses non-doctors (403 FORBIDDEN). No ERP task id yet. |
| Depends on | ADM-100, END-013, END-019, END-029 |
| FRD reference | FRD_Fixobese_Admin_Medicines_Dose_Titration_docx.txt 1.3, 2.1 (Prescribe), 3, 3.2 |

**Description** — FRD section 3 lets Admin / Support and the Super-admin prescribe 'when needed' with the same form as the Endocrinologist. The ERP guide does not allow it: capability `prescription.issue` is Endocrinologist-only and the issue endpoint requires a linked, enabled Healthcare Practitioner. This task exists only to record the decision and, if the BA and ERP team change the rule, to wire the admin entry point to the existing Endocrinologist prescribe screens (END-013..END-019); it does not re-specify the form (start date -7/+60 days, When to take, weekly day, change type per line, stop reasons are in END-014..END-018). Open question 1 (same as ADM-100). Open question 2: if allowed, whose name and signature does the PDF carry when a non-doctor issues, and is a prescriber (practitioner) selected?

**Scope** — In: capability-gated Prescribe entry point reused from END-013 once the ERP allows it; refusal handling for 403 FORBIDDEN 'Only a doctor can issue a prescription.' mapped to a label. Out: the prescribe form itself, PDF generation (END-020).

**Acceptance criteria**
- AC-1 Given `can_prescribe` is false for the user, Then no Prescribe entry point exists in the Medicines tab, patient header or Today screen (ADM-100 AC-5).
- AC-2 Given `can_prescribe` is true for an admin user (after the ERP change), Then the Prescribe button opens the Endocrinologist prescribe screen (END-013) for that patient with no admin-specific fields.
- AC-3 Given a user without `prescription.issue` calls the prescribe route directly, Then the server answers 403 and the page shows the label 'You can't prescribe for this patient.' (never the raw backend message).
- AC-4 Given the server answers 403 FORBIDDEN 'Only a doctor can issue a prescription.' on submit, Then the form stays open with the entered data, the mapped label is shown, and no success state or PDF link is displayed.
- AC-5 Given the ERP and BA have not confirmed the change, Then the task remains WAITING EXTERNAL and the entry point is not built beyond the gating in AC-1.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_PRESCRIBE_FORBIDDEN_ERROR | You can't prescribe for this patient. | Inline error on 403 FORBIDDEN |
| existing: ENDO_PATIENT_PRESCRIBE_BUTTON | Prescribe | Entry point (shared END slot) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-101-01 | Component | P1 | can_prescribe false | Open Medicines tab and Today screen | No Prescribe entry point | AC-1, AC-5 |
| TC-ADM-101-02 | Component | P2 | can_prescribe true (mock) | Press Prescribe | Opens END-013 screen for the patient | AC-2 |
| TC-ADM-101-03 | Authz | P0 | Admin without prescription.issue | Open the prescribe route directly | Server 403; mapped label | AC-3 |
| TC-ADM-101-04 | API | P1 | Mock 403 FORBIDDEN on issue | Submit the form | Form kept, label shown, no PDF link | AC-4 |
| TC-ADM-101-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |
