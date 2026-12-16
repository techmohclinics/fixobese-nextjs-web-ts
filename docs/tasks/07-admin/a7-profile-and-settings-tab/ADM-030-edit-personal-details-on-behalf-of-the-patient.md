# ADM-030 — Edit personal details on behalf of the patient

| Field | Value |
| ----- | ----- |
| Epic | A7 Patient details: Profile & settings tab |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B33 (Profile & settings tab): no endpoint exists yet (guide 'What isn't built yet'); no endpoint for editing demographics although capability `patient.edit_demographics` exists |
| Depends on | ADM-029, FND-017, SHR-007 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 2.1 Personal Details (Edit, Validations), 7.3 Profile Changes |

**ERP guide v2 (2026-12-15)** — `portal.patient.update_details` (send only what changed, `expected_modified` from `details`, CONFLICT on a stale token) and `portal.patient.change_mobile` (separate, rate limit 30/h, ends the patient's app sign-ins) exist; capability `patient.edit_demographics`. The 18-year and name rules are the ERP's.

**Description** — 'Edit personal details' dialog on the Personal Details card for users with `patient.edit_demographics` (Business Admin, Clinic Admin): same fields as the app (names, gender, mobile, email, date of birth; photo is the patient's own and is not edited by staff). Validations (FRD 2.1): First and Last name mandatory, letters, spaces, apostrophes, dots and hyphens only, maximum 40 characters; Middle name optional with the same rules; Mobile mandatory, 10 digits starting 6-9, must not belong to another patient account; Email optional, valid format; Date of birth mandatory, not in the future, patient 18 or older. Changing the mobile number changes how the patient signs in: the patient gets a code on the new number at the next sign-in (no code is sent to the portal user). Every change is stored with who made it and when ('Last changed by <staff name> on <date>'); the audit log keeps old and new values. Conflicts to settle (Open question 1): names max 40 here vs 50 in the Add patient FRD and the ERP create (ADM-011) and 'dots' allowed here but not there; until BA aligns, the stricter combined rule is NOT applied and the ERP answer decides. Open question 2: should editing gender also update the OASIS biological sex (the assessment does this itself, ADM-021).

**Scope** — In: dialog, validation, save, concurrency, last-changed refresh. Out: Photo upload by staff; creating patients (ADM-011).

**Acceptance criteria**
- AC-1 Given a user with `patient.edit_demographics`, When the card renders, Then an Edit button opens 'Edit personal details' with First Name, Middle Name, Last Name, Gender, Mobile, Email and Date of Birth prefilled.
- AC-2 Given First/Last Name, When empty, longer than 40 characters, or containing other than letters, spaces, apostrophes, dots and hyphens, Then an error is shown and Save is disabled; Middle Name follows the same rules and may be empty.
- AC-3 Given Mobile, When not 10 digits starting 6-9, or when it belongs to another patient account (server error), Then the matching error shows on the field.
- AC-4 Given Date of Birth, When in the future or under 18 years ago, Then an error is shown; Email, when entered, must be valid.
- AC-5 Given a changed mobile number, When Save is pressed, Then a notice 'The patient will sign in with the new number. They get a code on it at the next sign-in.' is shown before confirming.
- AC-6 Given the server confirms, When Save succeeds, Then the card shows the new values and 'Last changed by <staff name> on <date>'; before that nothing changes.
- AC-7 Given the user lacks `patient.edit_demographics` or the patient is out of scope, When Save is attempted through the BFF, Then the answer is 403 and the UI shows a generic error.
- AC-8 Given the audit trail, When a save succeeds, Then the old and new values with user, role and time are recorded server-side (verified by the ERP contract test).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PROFILE_EDIT_TITLE | Edit personal details | Dialog title |
| ADMIN_PROFILE_EDIT_NAME_ERROR | Use letters, spaces, apostrophes, dots and hyphens only, up to 40 characters. | Name error |
| ADMIN_PROFILE_EDIT_MOBILE_ERROR | Enter a 10-digit mobile number starting with 6, 7, 8 or 9. | Mobile error |
| ADMIN_PROFILE_EDIT_MOBILE_TAKEN_ERROR | This mobile number belongs to another patient account. | Mobile error |
| ADMIN_PROFILE_EDIT_DOB_ERROR | Enter a valid date of birth. The patient must be 18 or older. | DOB error |
| ADMIN_PROFILE_EDIT_MOBILE_NOTICE | The patient will sign in with the new number. They get a code on it at the next sign-in. | Notice |
| ADMIN_PROFILE_EDIT_SAVED_TOAST | Personal details saved. | Toast |
| ADMIN_PROFILE_EDIT_ERROR | We could not save the details. Try again. | Error |
| existing: COMMON_BUTTON_SAVE / COMMON_BUTTON_CANCEL | Save / Cancel | Dialog buttons |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-030-01 | Component | P1 | Capability held | Open Edit | Prefilled dialog | AC-1 |
| TC-ADM-030-02 | Unit | P1 | Names table | '', 41 chars, "O'Neil-Rao Jr.", 'A1' | Reject, reject, accept, reject | AC-2 |
| TC-ADM-030-03 | API | P1 | Mock mobile-taken error | Save | Error on field | AC-3 |
| TC-ADM-030-04 | Unit | P1 | DOB 2010; future | Save | Errors | AC-4 |
| TC-ADM-030-05 | Component | P1 | Mobile changed | Save | Notice shown before confirm | AC-5 |
| TC-ADM-030-06 | API | P0 | Mock success after delay | Save | No change until response; then new values | AC-6 |
| TC-ADM-030-07 | Authz | P0 | Dietitian session | POST BFF edit | 403 | AC-7 |
| TC-ADM-030-08 | API | P1 | ERP contract test | Save change | Audit entry with old/new values | AC-8 |
| TC-ADM-030-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-16)** — Edit opens a dialog prefilled from the details. Names follow the FRD rule here (letters, spaces, apostrophes, dots, hyphens, up to 40); the ERP stays the authority. Only changed fields are sent with the `modified` token (`update_details`); a changed mobile goes to `change_mobile` after it, with the new token and the sign-in notice shown while it is edited. The card changes only after the ERP answers; if the first call saved and the second failed, the saved values show. ERP field messages become fixed codes in the route. The 403 for a user without `patient.edit_demographics` and the audit entry are the ERP's (not testable here); the Edit button is hidden without the capability. Not tried against the real ERP: it writes patient data.
