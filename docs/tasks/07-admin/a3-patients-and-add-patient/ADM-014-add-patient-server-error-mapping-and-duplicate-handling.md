# ADM-014 — Add patient: server error mapping and duplicate handling

| Field | Value |
| ----- | ----- |
| Epic | A3 Patients list extras and Add patient |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-011, ADM-013, FND-001, FND-017 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 3.1 (Mobile unique message), 3.4; ERP guide portal.patient.create errors |

**Description** — Maps every documented `portal.patient.create` failure to a field or banner without showing raw backend text. VALIDATION_ERROR `fields.mobile` (duplicate, or belongs to another clinic's patient), `fields.uid` (duplicate), `fields.clinic`, `fields.send_app_link` (WhatsApp not agreed or app link not configured); 403 OUT_OF_SCOPE (clinic not the user's); 429 RATE_LIMITED (60 per hour, plus 30 other-clinic mobile lookups per hour) with `details.retry_in`; 409 CONFLICT / IDEMPOTENCY_KEY_REUSED / REQUEST_IN_PROGRESS; 5xx. FRD message for the duplicate mobile: 'A patient with this mobile number already exists. Open their record from Patients instead.' Open question: the ERP says a mobile that belongs to another clinic's patient is refused but 'staff can book via mobile'; the FRD message would send an Admin to a record they cannot open. Proposed: for the same-clinic duplicate show the FRD message with a link to the patient; for other-clinic duplicate show a neutral message 'This mobile number is already registered.' (no record link, no clinic name) so nothing leaks. BA to confirm.

**Scope** — In: error mapper, inline errors, banner, retry-after countdown, tests per code. Out: The form fields (ADM-011/012) and save success (ADM-013).

**Acceptance criteria**
- AC-1 Given `fields.mobile` for a same-clinic duplicate, When the save fails, Then the Mobile field shows 'A patient with this mobile number already exists. Open their record from Patients instead.' with a link to the patient.
- AC-2 Given `fields.mobile` for another clinic's patient, When the save fails, Then the field shows the neutral message and neither the patient nor the clinic is named.
- AC-3 Given `fields.uid` duplicate, When the save fails, Then the UID field shows an inline error and focus moves to it.
- AC-4 Given 429 RATE_LIMITED with `details.retry_in`, When the save fails, Then a banner says to try again in N minutes and Save stays disabled until the time passes.
- AC-5 Given 403 OUT_OF_SCOPE on `clinic`, When the save fails, Then the Clinic field shows an error and the dropdown reloads; no other clinic data is revealed.
- AC-6 Given 409 REQUEST_IN_PROGRESS or CONFLICT, When the save fails, Then the form shows 'Still saving. Check the patient list before trying again.' and does not create a second patient.
- AC-7 Given 5xx or a network error, When the save fails, Then a generic banner with a retry button appears, entered data is kept, and no raw message is displayed.

**Checklist** — [x] Dev  [x] Labels  [x] Authorization  [x] Audit  [x] Notifications  [x] API adapter  [x] Accessibility  [x] Responsive  [x] Tests written  [x] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_NEW_PATIENT_MOBILE_DUPLICATE_ERROR | A patient with this mobile number already exists. Open their record from Patients instead. | Mobile field (same clinic) |
| ADMIN_NEW_PATIENT_MOBILE_REGISTERED_ERROR | This mobile number is already registered. | Mobile field (other clinic) |
| ADMIN_NEW_PATIENT_UID_DUPLICATE_ERROR | This identification number is already used. | UID field |
| ADMIN_NEW_PATIENT_RATE_LIMIT_ERROR | Too many patients added. Try again in {minutes} minutes. | Banner |
| ADMIN_NEW_PATIENT_CLINIC_ERROR | Choose a clinic from the list. | Clinic field |
| ADMIN_NEW_PATIENT_IN_PROGRESS_ERROR | Still saving. Check the patient list before trying again. | Banner |
| ADMIN_NEW_PATIENT_GENERIC_ERROR | We could not save the patient. Try again. | Banner |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-014-01 | API | P0 | Mock fields.mobile same clinic | Save | FRD message + link to patient | AC-1 |
| TC-ADM-014-02 | API | P0 | Mock fields.mobile other clinic | Save | Neutral message; no name/clinic | AC-2 |
| TC-ADM-014-03 | API | P1 | Mock fields.uid | Save | Inline UID error, focus on field | AC-3 |
| TC-ADM-014-04 | API | P1 | Mock 429 retry_in=600 | Save | Banner '10 minutes'; Save disabled | AC-4 |
| TC-ADM-014-05 | Authz | P0 | Mock 403 OUT_OF_SCOPE | Save | Clinic error; dropdown reloaded | AC-5 |
| TC-ADM-014-06 | API | P1 | Mock 409 REQUEST_IN_PROGRESS | Save | In-progress banner; no second create | AC-6 |
| TC-ADM-014-07 | API | P1 | Mock 503 | Save | Generic banner; data kept; retry works | AC-7 |
| TC-ADM-014-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-15)** — Built. The route turns the ERP's `fields` into fixed codes (`duplicate`, `other_clinic`, `whatsapp_not_agreed`, `link_not_configured`, `invalid`) so no ERP text reaches the browser. The two duplicate-mobile cases share one ERP code, so the route tells them apart by the message text ("another clinic"); this is the one place a message is read. The same-clinic link goes to `/patients?q=<mobile>` because the ERP does not return the patient id. Rate limit: banner in whole minutes (rounded up), Save off until the wait ends, key reset. 409 and in-progress keep the idempotency key; a 5xx or network error keeps data and key and shows Try again. Out-of-scope or invalid clinic clears the choice and reloads the clinic list. Other refused fields show the existing 'Missing or invalid: ...' banner.
