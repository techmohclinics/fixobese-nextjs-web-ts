# ADM-078 — Patient package tab: assign package and change end date (Admin)

| Field | Value |
| ----- | ----- |
| Epic | S5 Packages and visits left |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B15 to B18 (packages) not built; role conflict on `package.assign` (Open question 37) |
| Depends on | ADM-077, SHR-002, END-012 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 9.3, 9.2 |

**Description** — On Patient details > Package: Assign package (Package = active packages of the patient's clinic, Start date default today, both mandatory), End date (start date + duration, shown on Patient details and in the app 'Ends in N days'), and, for Admin / Support and the Super-admin, changing the end date. After the end date the app shows 'Ended' and the tiles are disabled with 'Your package has ended — please contact the clinic.'; booked future appointments stay. The shared Package tab for the endocrinologist is END-012; only the Admin differences are specified here.

Contradiction: FRD says Admin / Support, Super-admin or the endocrinologist can assign; the ERP capability appendix gives `package.assign` only to Endocrinologist and `package.change_end_date` to Business Admin and Clinic Admin (Open question 37: should `package.assign` also be given to Business Admin and Clinic Admin?). The UI follows capabilities: the Assign control shows only with `package.assign`, the End date control only with `package.change_end_date`.

**Scope** — In: Assign form for admin, end-date change with reason? (FRD silent), display of end date and remaining days, scope. Out: Endocrinologist assignment (END-012), package builder (ADM-077).

**Acceptance criteria**
- AC-1 Given the Package tab with `package.assign`, Then 'Assign package' lists only active packages of the patient's clinic and Start date defaults to today; both are mandatory.
- AC-2 Given a package is assigned, Then the End date shows start date + duration and 'Ends in N days'.
- AC-3 Given `package.change_end_date`, Then 'Change end date' is offered and the new date must not be before the start date; success is shown after the server confirms.
- AC-4 Given the end date has passed, Then the tab shows 'Ended' and the booking dialog tiles are disabled (ADM-058).
- AC-5 Given a user with only `package.change_end_date` (no `package.assign`), Then the Assign control is hidden.
- AC-6 Given a patient outside the user's clinics, Then the server answers not found/forbidden and nothing is shown.
- AC-7 Given an Endocrinologist who also holds admin rights, Then the capability-driven controls appear in the Endocrinologist portal tab without role checks.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PATIENT_PACKAGE_ASSIGN_BUTTON | Assign package | Button |
| ADMIN_PATIENT_PACKAGE_PACKAGE_LABEL | Package | Field |
| ADMIN_PATIENT_PACKAGE_START_LABEL | Start date | Field |
| ADMIN_PATIENT_PACKAGE_END_LABEL | End date | Row |
| ADMIN_PATIENT_PACKAGE_ENDS_IN | Ends in {days} days | Row |
| ADMIN_PATIENT_PACKAGE_ENDED_BADGE | Ended | Badge |
| ADMIN_PATIENT_PACKAGE_CHANGE_END_BUTTON | Change end date | Button |
| ADMIN_PATIENT_PACKAGE_END_ERROR | The end date cannot be before the start date. | Validation |
| ADMIN_PATIENT_PACKAGE_SAVED_TOAST | Package saved | Toast |
| ADMIN_PATIENT_PACKAGE_NONE | No package assigned | Empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-078-01 | E2E | P1 | Patient without package; user with package.assign | Assign | Saved after OK; end date shown | AC-1, AC-2 |
| TC-ADM-078-02 | Component | P1 | User with change_end_date | Change to earlier date | Error; valid date saves | AC-3 |
| TC-ADM-078-03 | Component | P1 | Ended package | Render; open booking | Ended badge; tiles disabled | AC-4 |
| TC-ADM-078-04 | Authz | P0 | Only change_end_date | Open tab | Assign hidden; replay assign 403 | AC-5 |
| TC-ADM-078-05 | Authz | P0 | Other clinic patient | Open tab | Not found | AC-6 |
| TC-ADM-078-06 | Component | P2 | Endocrinologist with admin caps | Open tab | Controls by capability | AC-7 |
| TC-ADM-078-07 | Component | P1 | No package | Open | Empty text | AC-2 |
| TC-ADM-078-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: patient_packages (B16 to B18). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Assign package dialog (active packages of the patient's clinic from `offered`, start date default today, past allowed, end date read-only from `package_end_date`, never computed here), replace note when a package is running, change end date shared with ADM-031. Refused fields show our own messages (the ERP's text is not shown). The ERP has no idempotency key on assign, so the button is disabled while saving and the dialog closes only after the answer. Tests TC-ADM-078-01, -04, -08 to -10.
