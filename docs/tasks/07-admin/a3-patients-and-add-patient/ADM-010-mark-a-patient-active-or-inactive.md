# ADM-010 — Mark a patient active or inactive

| Field | Value |
| ----- | ----- |
| Epic | A3 Patients list extras and Add patient |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (the ERP guide answers open question 1) |
| Depends on | SHR-002, SHR-011, ADM-005 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 3.2 (Status read-only 'Active' for a new patient), 2.1 (Status Active/Inactive); ERP guide portal.patient.set_active |

**Description** — Admin-only action on Patient details (header slot of SHR-002): mark a patient Active or Inactive via `portal.patient.set_active` (capability `patient.set_active`, Business Admin and Clinic Admin). Neither FRD describes this action; it is in the ERP and the capability catalogue, and the list has Active/Inactive chips. Open question 1: what deactivation means for upcoming appointments, the app account and reminders (not stated); until answered the UI only changes the flag and shows a confirmation. Open question 2: is a reason required (the audit of the ERP records no reason). The same state sent twice is a no-op with no audit; after a change the patient moves to the top of the list, so the list must refetch. No delete of patients exists.

**Scope** — In: button (Mark inactive / Mark active), confirmation dialog, server call, header badge update, list refetch, errors. Out: Cancelling appointments or closing the app account.

**Acceptance criteria**
- AC-1 Given a patient is Active and the user holds `patient.set_active`, When the header renders, Then a 'Mark inactive' button is drawn; for an Inactive patient it reads 'Mark active'.
- AC-2 Given the button is pressed, When the confirmation dialog opens, Then it names the patient and has Confirm and Cancel; Cancel changes nothing.
- AC-3 Given Confirm, When `portal.patient.set_active` returns success, Then the header badge flips to Inactive (or Active), a toast confirms, and the Patients list refetches; before the server answers the badge does not change.
- AC-4 Given the server returns 403 OUT_OF_SCOPE or FORBIDDEN, When Confirm is pressed, Then an error toast with generic wording is shown and the badge stays unchanged.
- AC-5 Given the user lacks `patient.set_active`, When the header renders, Then the button is not drawn.
- AC-6 Given the double-click on Confirm, When pressed twice, Then only one request is sent (submit safety, FND-017).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PATIENT_MARK_INACTIVE_BUTTON | Mark inactive | Header button |
| ADMIN_PATIENT_MARK_ACTIVE_BUTTON | Mark active | Header button |
| ADMIN_PATIENT_SET_ACTIVE_CONFIRM_TITLE | Mark {patient} {state}? | Dialog title ({state} = active / inactive) |
| ADMIN_PATIENT_SET_ACTIVE_CONFIRM_BODY | The patient will show as {state} in lists. | Dialog body |
| ADMIN_PATIENT_SET_ACTIVE_TOAST | {patient} is now {state}. | Success toast |
| ADMIN_PATIENT_SET_ACTIVE_ERROR | We could not change the status. Try again. | Error toast |
| existing: COMMON_BUTTON_CONFIRM / COMMON_BUTTON_CANCEL | Confirm / Cancel | Dialog buttons |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-010-01 | E2E | P1 | Active patient | Open header | 'Mark inactive' shown; Inactive patient shows 'Mark active' | AC-1 |
| TC-ADM-010-02 | Component | P1 | Dialog open | Press Cancel | No request; state unchanged | AC-2 |
| TC-ADM-010-03 | API | P0 | Mock set_active ok after 2 s | Confirm | Badge flips only after response; list refetched | AC-3 |
| TC-ADM-010-04 | API | P0 | set_active returns 403 OUT_OF_SCOPE | Confirm | Error toast; badge unchanged | AC-4 |
| TC-ADM-010-05 | Authz | P0 | User without patient.set_active | Open header; call BFF route | Button absent; BFF 403 | AC-5 |
| TC-ADM-010-06 | Component | P1 | Slow response | Double-click Confirm | One request | AC-6 |
| TC-ADM-010-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

## Built (2026-12-23)

- **Business rule (open question 1) answered by the ERP guide:** `portal.patient.set_active` marks a patient active or inactive "for lists and filters. Inactive patients keep the app." The flag changes nothing else: no appointment is cancelled, the app account stays. The same state sent twice is a no-op and writes no audit. **Open question 2:** the endpoint takes no reason, so none is asked.
- Route `POST /api/patients/<id>/active` (`{active: boolean}`; patient only from the path; out of scope is the same 404 as unknown; capability refusal is 403). Button `set-active-button.tsx` in the Patient Details header, shown with `patient.set_active`, with a confirmation dialog that names the patient. The badge flips only after the ERP answers (the page reloads the patient), and a toast confirms. A refusal shows a plain error and changes nothing; Confirm is disabled while sending.
- Labels differ from the card: the title, body and toast are split into active and inactive keys so the sentence never uses a placeholder for the word "active/inactive" (nine `ADMIN_PATIENT_*` keys). The inactive dialog says the patient keeps the app.
- The Patients list loads its rows every time it opens, so it shows the new state when you go back; it is not kept in a cache.
- Tests: TC-ADM-010-01 to 08 (`set-active-button.test.tsx`, `set-active-routes.test.ts`, `patient-details.test.tsx`); the route is in the authz matrix and the write-route scan.

