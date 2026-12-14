# ADM-038 — Clinic details screen (contact details shown in the app)

| Field | Value |
| ----- | ----- |
| Epic | A9 Clinic details, reminders and patient content |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: no endpoint documented for this screen and no ERP task id stated in the guide (ask the ERP team); no capability code for 'Clinic details' either |
| Depends on | FND-013, FND-017, ADM-005, ADM-006 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 4 Clinic Details, 4.1 Fields |

**Description** — New screen Clinic > Clinic details. It holds what the app shows under Help > Contact the clinic, Help > Emergency contacts and My clinic and package > Call the clinic. Admin / Support sees and edits their own clinic; Super-admin sees all clinics (clinic context of ADM-006); the Staff & clinics > Configure dialog (ADM-045) gets an 'Edit app contact details' button that opens the same form. Fields: Address (mandatory, max 200), Maps Location (mandatory; the place opened by 'Open in maps', e.g. 'Linking Road, Bandra West'), Open Days (mandatory, e.g. 'Mon–Sat'), Opens / Closes (HH:MM, both mandatory, closing after opening; shown as 'Open today 9:00 AM – 7:00 PM'), Reception Phone (mandatory; kept in step with the clinic phone of Staff & clinics > Configure), After-hours Number (optional; the Emergency contacts row is hidden when empty), WhatsApp Number and Reply Note (optional; row hidden when the number is empty; note e.g. 'Replies within a few hours'), Clinic Email (optional, valid email when entered). Save: the app shows the details straight away and the opening hours also update the clinic hours used for the closed-hours notice (the shell already shows a clinic open/closed badge: SHELL_CLINIC_OPEN_BADGE / SHELL_CLINIC_CLOSED_BADGE). Emergency contacts also lists 'Your care team' with 'Through the clinic only' (app side). Open question 1: capability for this screen (assumed `masters.staff_clinics` for Super-admin; Admin has none in the catalogue). Open question 2: phone format for reception, after-hours and WhatsApp numbers (Indian 10-digit?).

**Scope** — In: form, validation, save, per-clinic selection for Super-admin, link from Configure dialog. Out: App rendering of these details; the Configure dialog itself (ADM-045).

**Acceptance criteria**
- AC-1 Given an Admin of one clinic, When the screen opens, Then it shows that clinic's details; a Super-admin sees the clinic chosen in the clinic context (ADM-006) with a clinic selector.
- AC-2 Given Address (mandatory, max 200), Maps Location, Open Days, Opens and Closes and Reception Phone, When left empty or over the limit, Then field errors show and Save is disabled.
- AC-3 Given Opens and Closes, When Closes is not after Opens, Then the error 'Closing time must be after opening time.' is shown.
- AC-4 Given Clinic Email entered, When it is not a valid address, Then an error is shown; empty is allowed; After-hours Number and WhatsApp Number are optional.
- AC-5 Given Save is pressed, When the server confirms, Then a success toast shows and the form reflects the saved values; before that nothing is marked saved.
- AC-6 Given an Admin of clinic A, When the save for clinic B is attempted through the BFF, Then the server answers 403 OUT_OF_SCOPE and no data is changed.
- AC-7 Given the audit rule, When a save succeeds, Then the change is recorded server-side with user, role, clinic and time ('Changes to Clinic details').
- AC-8 Given the user lacks the capability, When the route is opened, Then the forbidden state shows.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_CLINIC_DETAILS_TITLE | Clinic details | Page title |
| ADMIN_CLINIC_DETAILS_ADDRESS_LABEL | Address | Field |
| ADMIN_CLINIC_DETAILS_MAPS_LABEL | Maps Location | Field |
| ADMIN_CLINIC_DETAILS_OPEN_DAYS_LABEL | Open Days | Field |
| ADMIN_CLINIC_DETAILS_OPENS_LABEL | Opens | Field |
| ADMIN_CLINIC_DETAILS_CLOSES_LABEL | Closes | Field |
| ADMIN_CLINIC_DETAILS_CLOSING_ERROR | Closing time must be after opening time. | Error |
| ADMIN_CLINIC_DETAILS_RECEPTION_LABEL | Reception Phone | Field |
| ADMIN_CLINIC_DETAILS_AFTER_HOURS_LABEL | After-hours Number | Field |
| ADMIN_CLINIC_DETAILS_AFTER_HOURS_HELPER | Shown on Emergency contacts. When empty, the row is hidden. | Helper |
| ADMIN_CLINIC_DETAILS_WHATSAPP_LABEL | WhatsApp Number | Field |
| ADMIN_CLINIC_DETAILS_REPLY_NOTE_LABEL | Reply Note | Field |
| ADMIN_CLINIC_DETAILS_EMAIL_LABEL | Clinic Email | Field |
| ADMIN_CLINIC_DETAILS_EMAIL_ERROR | Enter a valid email address. | Error |
| ADMIN_CLINIC_DETAILS_SAVED_TOAST | Clinic details saved. | Toast |
| ADMIN_CLINIC_DETAILS_SAVE_ERROR | We could not save the clinic details. Try again. | Error |
| ADMIN_CLINIC_DETAILS_REQUIRED_ERROR | This field is required. | Error |
| ADMIN_CLINIC_DETAILS_TOO_LONG_ERROR | Use at most {max} characters. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-038-01 | E2E | P1 | Admin of SUR; Super-admin | Open screen | Own clinic; selector for Super-admin | AC-1 |
| TC-ADM-038-02 | Unit | P1 | Empty / 201-char address | Save | Errors; Save disabled | AC-2 |
| TC-ADM-038-03 | Unit | P1 | Opens 18:00 Closes 09:00 | Save | Closing-time error | AC-3 |
| TC-ADM-038-04 | Unit | P2 | Email 'a@' | Save | Error; empties allowed | AC-4 |
| TC-ADM-038-05 | API | P0 | Delayed success | Save | Toast only after response | AC-5 |
| TC-ADM-038-06 | Authz | P0 | Admin of A; clinic B payload | POST BFF | 403; unchanged | AC-6 |
| TC-ADM-038-07 | API | P1 | ERP contract test | Save | Audit entry exists | AC-7 |
| TC-ADM-038-08 | Authz | P0 | User without capability | Open route | Forbidden | AC-8 |
| TC-ADM-038-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |
