# ADM-079 — Visits left, trial counts and dietitian trial display rules

| Field | Value |
| ----- | ----- |
| Epic | S5 Packages and visits left |
| Portal | Admin / Support |
| Type | Task |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B15 to B18 (packages) not built (visits-left counts, `uses`, `trial` are always null) |
| Depends on | ADM-076 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 9.2, 9.4, 9.5 |

**Description** — Pure helper and display rules used by booking Step 2/3, the summary 'Uses' line and the details dialog. Visits left = sessions - (booked + completed + didn't attend); free trials are counted separately ('1 trial session' / 'used'); cancelled visits go back; counselling and psychologist sessions are 'Not counted against the package'. The dietitian trial is selected per patient by the endocrinologist (Selected / Not selected, default Not selected; only while the package includes a trial that is unused) and is read-only in the admin portal's Appointment details. The personal-trainer trial shows '1 trial session · used / not used' on the app's My clinic and package and is booked by the clinic through the personal trainers screen. The calculation must come from the server counts; the helper only formats and never recomputes balances from the appointment list.

Open question 38: the ERP does not expose the trial flag or counts (B15-B18); until then no count is shown anywhere (no guess from the list).

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Formatter and display rules, 'Uses' text variants, read-only trial display, trainer trial text. Out: Counts themselves (server).

**Acceptance criteria**
- AC-1 Given counts from the server, Then the formatter returns '<left> of <total> visits left' and '<left> of <total> sessions left' exactly.
- AC-2 Given a free trial unused, Then '1 trial session' is shown; used, Then 'used'.
- AC-3 Given the doctor selected the dietitian trial, Then the details dialog shows 'The dietitian trial' read-only and no switch is offered in the admin portal.
- AC-4 Given a counselling or psychologist session, Then Uses shows 'Not counted against the package'.
- AC-5 Given the server sends null counts or null `uses`, Then no Uses line is drawn (no zero shown).
- AC-6 Given the helper is used by several screens, Then it is a shared pure module with unit tests for all examples above.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PACKAGE_USES_VISIT | {used} of {total} {service} visits | Details Uses |
| ADMIN_PACKAGE_USES_TRIAL | The {service} trial | Details Uses |
| ADMIN_PACKAGE_USES_NOT_COUNTED | Not counted against the package | Details Uses |
| ADMIN_PACKAGE_TRIAL_USED | used | Trial status |
| ADMIN_PACKAGE_TRIAL_NOT_USED | not used | Trial status |
| ADMIN_PACKAGE_TRIAL_SELECTED_LABEL | Dietitian trial: Selected | Read-only |
| ADMIN_PACKAGE_TRIAL_NOT_SELECTED_LABEL | Dietitian trial: Not selected | Read-only |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-079-01 | Unit | P1 | Counts 2 of 3 | Format | Exact texts | AC-1 |
| TC-ADM-079-02 | Unit | P1 | Trial unused/used | Format | '1 trial session' / 'used' | AC-2 |
| TC-ADM-079-03 | Component | P1 | Trial selected | Render details | Read-only text, no switch | AC-3 |
| TC-ADM-079-04 | Component | P1 | Counselling visit | Render | 'Not counted against the package' | AC-4 |
| TC-ADM-079-05 | Component | P0 | null counts | Render | No Uses line, no zero | AC-5 |
| TC-ADM-079-06 | Authz | P1 | Clinic Admin | Try to change trial | No control; server has none | AC-3 |
| TC-ADM-079-07 | Unit | P2 | Module | Run suite | Shared module imported by 3 screens | AC-6 |
| TC-ADM-079-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `trial` and `uses` are filled now (B17). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — The trial display rules are in `PackageCard`: read-only "Dietitian trial: Selected / Not selected" without `package.nutritionist_trial` (TC-ADM-079-03); the visits-left helper for booking Step 2 stays for ADM-058 (uses `package_tiles`' own `subtitle`). Not marked READY: ADM-079's formatter module is not built because the ERP now sends the texts (`uses`, `subtitle`).

**Progress notes (2026-12-17)** — Closed without a formatter module: the ERP sends the finished texts (`uses`, `subtitle`), so a helper that formats counts would only recompute what the server already says (AC-6 dropped on purpose). AC-2/AC-3/AC-6 trial display: `PackageCard` (TC-ADM-079-03). AC-5: the list and the details dialog draw the Uses line only when `uses` is not null (tests in `appointments-list.test.tsx` and `appointment-details-dialog.test.tsx`). Counselling shows the ERP's own 'Not counted against the package'.
