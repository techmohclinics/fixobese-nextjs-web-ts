# ADM-037 — Erase my data and Account deletion: Super-admin completion and effects

| Field | Value |
| ----- | ----- |
| Epic | A8 Patient requests (data rights, grievances, deletion) |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: patient requests (data-rights, grievance, erasure, deletion) have no endpoint; the catalogue lists `request.work` and `request.complete_erasure` but the guide documents no ERP task id (ask the ERP team); completion effects (what is erased) need an ERP contract |
| Depends on | ADM-036, FND-015 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 3.1 Request Types, 3.3 (Complete: Validations), 1.4 Who Can Do What |

**Scope change (2026-12-15)** — The Super-admin completes these in the ERP's portal. Here only the Admin / Support part remains: the note, In progress and notes, no Complete.

**Description** — Rules on top of ADM-036. Erase my data and Account deletion can be completed by the Super-admin only (capability `request.complete_erasure`, Business Admin only). Admin / Support sees a note and can mark such requests In progress and add notes, but not Complete (Reject is not stated for Admin: Open question 1). Erase my data: erases data the clinic is not required by law to keep; the account stays open. Account deletion: closes the account and removes the patient's data from the app, keeping what the law requires. Access my data: completing means the clinic has emailed a copy to the email on file (the portal does not generate the export; Open question 2: does the ERP generate it, or is it manual?). A completed Withdraw consent of Research database sets that consent to Withdrawn. Because erasure is irreversible ('Once approved, it can't be undone'), completion needs a confirmation dialog naming the patient and the request, and the audit entry records user, role, request and time. Open question 3: what exactly the portal must show after erasure for the patient record (anonymised name?).

**Scope** — In: capability gate on Complete, Admin-side note, confirmation dialog, post-completion state, audit expectations. Out: The generic request dialog (ADM-036).

**Acceptance criteria**
- AC-1 Given an Erase my data or Account deletion request and a user without `request.complete_erasure`, When the dialog opens, Then Complete is not drawn, a note reads 'Only a Super-admin can complete this request.' and Mark in progress and notes remain available.
- AC-2 Given a Super-admin, When Complete is pressed on such a request, Then a confirmation dialog states that it cannot be undone and names the patient and request number; Cancel changes nothing.
- AC-3 Given the confirmation is accepted and the server confirms, When completion succeeds, Then the status is Completed with the reply and the success state appears only after the server answer.
- AC-4 Given an Access my data request, When Complete is used, Then the guidance states the copy goes to the email on file and the reply text can mention it; no file is generated in the portal.
- AC-5 Given a Withdraw consent request for Research database, When Complete succeeds, Then the patient's Research database consent shows Withdrawn on Profile & settings (ADM-034).
- AC-6 Given a direct API call by a user without `request.complete_erasure`, When Complete is sent for an erasure type, Then the server answers 403 FORBIDDEN and nothing changes.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_REQUEST_SUPERADMIN_ONLY_NOTE | Only a Super-admin can complete this request. | Note for Admin |
| ADMIN_REQUEST_ERASE_CONFIRM_TITLE | Complete {number} for {patient}? | Confirm dialog |
| ADMIN_REQUEST_ERASE_CONFIRM_BODY | This cannot be undone. Data the clinic is not required by law to keep will be erased. | Confirm dialog (erase) |
| ADMIN_REQUEST_DELETE_CONFIRM_BODY | This cannot be undone. The account will be closed and the patient's data removed from the app. | Confirm dialog (deletion) |
| ADMIN_REQUEST_ACCESS_COPY_NOTE | The copy goes to the email address on file. | Access my data note |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-037-01 | Authz | P0 | Clinic Admin | Open an erasure request | No Complete; note; Mark in progress works | AC-1 |
| TC-ADM-037-02 | Component | P0 | Super-admin | Press Complete | Confirm dialog; Cancel no-op | AC-2 |
| TC-ADM-037-03 | API | P0 | Delayed success | Confirm | Completed only after response | AC-3 |
| TC-ADM-037-04 | Component | P2 | Access request | Open | Guidance; no export control | AC-4 |
| TC-ADM-037-05 | API | P1 | Research withdraw completed | Complete; open profile | Withdrawn shown | AC-5 |
| TC-ADM-037-06 | Authz | P0 | Clinic Admin token | POST Complete erasure | 403 FORBIDDEN | AC-6 |
| TC-ADM-037-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
