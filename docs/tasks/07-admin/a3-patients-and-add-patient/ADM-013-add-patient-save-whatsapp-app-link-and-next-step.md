# ADM-013 — Add patient: save, WhatsApp app link and next step

| Field | Value |
| ----- | ----- |
| Epic | A3 Patients list extras and Add patient |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (WhatsApp consent control needs BA confirmation, Open question 1) |
| Depends on | ADM-011, ADM-012, ADM-020, ADM-016, FND-017, SHR-011 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 3.4 Save & Next Step, 1.2 Two Ways a Patient Starts; ERP guide portal.patient.create, patient.send_app_link |

**Progress (2026-12-15)** — Built. `POST /api/patients` (`portal.patient.create`) needs an `Idempotency-Key`, validates the body, and asks for the app link only when the patient agreed to WhatsApp too; `NewPatientScreen` has the Save button (saving state), the two checkboxes ("Patient agreed to WhatsApp messages", default off; "Send the app link by WhatsApp", disabled and unticked without consent, ticked by default with it), the "Missing or invalid: ..." message naming the fields, the success toast, the header badges after the save (Active, the patient id, "Awaiting patient (0/5)"), the locked form, and the "Next: complete onboarding." panel. One key per form: a retry after a failure re-sends the same key, and a fresh key is used only after the ERP refused the call. Differences: (1) the consent checkbox is the proposal from open question 1, not yet confirmed by the BA; (2) "Ask them to use the app (send link)" is drawn disabled until ADM-016 builds sending a link later; (3) "Fill the assessment now" goes to `/onboarding/{id}`, which ADM-020 builds (not found until then); (4) the capability is checked by the ERP, which answers 403 (the BFF makes no extra pre-check, so TC-ADM-013-09 checks that the 403 is passed on); (5) server refusals show the generic error until ADM-014 maps each one to its field (duplicate mobile, UID, rate limit). Tests: `new-patient-screen.test.tsx` (TC-ADM-013-01 to 08, 10) and `new-patient-routes.test.ts` (create route). Not checked in a browser or against the real ERP (no Admin test account; creating patients was not authorised).

**Description** — Save button of New Patient. Validates the FRD 3.1 fields, calls `portal.patient.create` (capability `patient.create`; 60 per hour) with an Idempotency-Key per form instance, creates the patient with onboarding status 'Awaiting patient (0/5)', and the badge changes from 'Not Saved' to 'Active'. If 'Send the app link by WhatsApp' is ticked (default ticked in the FRD) the link is sent by the server (`send_app_link: true`) and the toast reads 'Saved · sign-up link sent to <mobile>'. Then the note 'Next: complete onboarding.' offers: 'Fill the assessment now' (opens ADM-020), 'Ask them to use the app (send link)' (shown only if the link was not sent, uses ADM-016), 'Back to patients'. FRD vs ERP: (a) the FRD says SMS in 1.2 and section 8 but also WhatsApp in 3.1/3.4; follow the WhatsApp decision and the ERP; (b) the ERP requires `whatsapp` (boolean) and refuses `send_app_link: true` when `whatsapp` is false ('not asked'), but the FRD has no WhatsApp-consent control: proposal, a checkbox 'Patient agreed to WhatsApp messages' (maps to `whatsapp: true`) that must be ticked for the link checkbox to be enabled. Open question 1: confirm that, and whether the link checkbox stays default-ticked. Never show success before the server confirms.

**Scope** — In: Save, idempotency, WhatsApp consent and link checkboxes, success toast, next-step panel, navigation. Out: Server error mapping (ADM-014), sending a link later (ADM-016), the assessment record (ADM-020).

**Acceptance criteria**
- AC-1 Given all mandatory fields are valid, When Save is pressed, Then `portal.patient.create` is called once with an Idempotency-Key and the button shows a saving state; nothing is marked saved before the answer.
- AC-2 Given the server returns the new patient, When the save succeeds, Then the badge changes from 'Not Saved' to 'Active', the patient id (FXO-NNNN) is shown, and onboarding status reads 'Awaiting patient (0/5)'.
- AC-3 Given 'Send the app link by WhatsApp' was ticked and the server reports `app_link_requested`, When the save succeeds, Then the toast reads 'Saved · sign-up link sent to <mobile>'; if the link was not requested the toast reads 'Saved'.
- AC-4 Given the save succeeded, When the page updates, Then the note 'Next: complete onboarding.' offers 'Fill the assessment now', 'Back to patients' and, only when the link was not sent, 'Ask them to use the app (send link)'.
- AC-5 Given 'Fill the assessment now', When pressed, Then the Onboarding assessment record (ADM-020) opens for the new patient.
- AC-6 Given any mandatory field is missing or invalid, When Save is pressed, Then no request is sent, the page shows 'Missing or invalid: <fields>' (names of the offending fields) and stays on the Details tab.
- AC-7 Given the patient has not agreed to WhatsApp messages, When the form renders, Then the 'Send the app link by WhatsApp' checkbox is disabled and unticked and `send_app_link` is never sent as true.
- AC-8 Given a retry after a lost response, When Save is pressed again with the same Idempotency-Key, Then the first result is shown and no second link is sent.

**Checklist** — [x] Dev  [x] Labels  [x] Authorization  [ ] Audit  [ ] Notifications  [x] API adapter  [ ] Accessibility  [ ] Responsive  [x] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_NEW_PATIENT_SAVE_BUTTON | Save | Page header (existing: COMMON_BUTTON_SAVE may be reused) |
| ADMIN_NEW_PATIENT_SAVED_BADGE | Active | Header badge after save |
| ADMIN_NEW_PATIENT_SEND_LINK_LABEL | Send the app link by WhatsApp | Checkbox |
| ADMIN_NEW_PATIENT_SEND_LINK_HELPER | — the patient signs in with this mobile number and sees “Welcome back” | Checkbox helper |
| ADMIN_NEW_PATIENT_WHATSAPP_AGREED_LABEL | Patient agreed to WhatsApp messages | Consent checkbox (proposed) |
| ADMIN_NEW_PATIENT_SAVED_LINK_TOAST | Saved · sign-up link sent to {mobile} | Success toast |
| ADMIN_NEW_PATIENT_SAVED_TOAST | Saved | Success toast without link |
| ADMIN_NEW_PATIENT_MISSING_FIELDS_ERROR | Missing or invalid: {fields} | Form error |
| ADMIN_NEW_PATIENT_NEXT_STEP_TITLE | Next: complete onboarding. | Next-step note |
| ADMIN_NEW_PATIENT_FILL_ASSESSMENT_BUTTON | Fill the assessment now | Next-step option |
| ADMIN_NEW_PATIENT_SEND_LINK_BUTTON | Ask them to use the app (send link) | Next-step option |
| ADMIN_NEW_PATIENT_BACK_BUTTON | Back to patients | Next-step option |
| existing: PATIENT_ONBOARDING_AWAITING_PATIENT_BADGE | Awaiting patient ({done}/5) | Status after save |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-013-01 | API | P0 | Valid form; mock create returns FXO-0042 | Save | One create call with Idempotency-Key; saving state | AC-1 |
| TC-ADM-013-02 | E2E | P0 | Same | Save | Badge 'Active'; id FXO-0042; 'Awaiting patient (0/5)' | AC-2 |
| TC-ADM-013-03 | API | P1 | Link ticked, mock app_link_requested=true | Save | Toast 'Saved · sign-up link sent to 9876543210' | AC-3 |
| TC-ADM-013-04 | E2E | P1 | Link not ticked | Save | Next-step shows 3 options incl. send link; with link sent only 2 | AC-4 |
| TC-ADM-013-05 | E2E | P1 | After save | Click 'Fill the assessment now' | Assessment record of FXO-0042 opens | AC-5 |
| TC-ADM-013-06 | Component | P0 | Empty last name and bad mobile | Save | No request; 'Missing or invalid: Last Name, Mobile Number'; stays on Details | AC-6 |
| TC-ADM-013-07 | Component | P0 | Consent checkbox unticked | Render | Link checkbox disabled; payload send_app_link false | AC-7 |
| TC-ADM-013-08 | API | P0 | Idempotency replay | Resend same key after timeout | First result; one link only | AC-8 |
| TC-ADM-013-09 | Authz | P0 | User without patient.create | POST create via BFF | 403; no ERP call | AC-1 |
| TC-ADM-013-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
