# ADM-124 — Record body fat and muscle mass (Admin)

| Field | Value |
| ----- | ----- |
| Epic | Lab values and body composition entry (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP: no body-composition readings endpoint (END-010 note: use `portal.assessment.save` only if the ERP confirms; no ERP task id yet) |
| Depends on | SHR-005, END-010, ADM-123, FND-013 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 3 (last paragraph); capability appendix `measurement.record_body_comp` |

**ERP guide v2 (2026-12-15)** — `portal.health.record_body_comp` records body fat or muscle mass (capability `measurement.record_body_comp`; Clinic Admin and Endocrinologist hold it).

**Description** — Admin counterpart of END-010: '+ Record reading' for Body fat % and Muscle mass % by holders of `measurement.record_body_comp` (Business Admin, Clinic Admin, Endocrinologist). Reading saved with today's date and source 'Recorded at clinic' (SHR-005 shows the source). Validation as in END-010: body fat 3 to 70 %, muscle mass 10 to 70 %, one decimal. The ERP has no readings endpoint; `patient.overview.values.body` returns `latest {value, measured_on, source}`. Admin reuses the END-010 dialog through the SHR-005 `readingActions` slot; this task only wires the admin capability and the entry from the Records tab and adds admin tests. It stays WAITING EXTERNAL with END-010. Open question 17 (weight, waist, height `measurement.record`) applies.

**Scope** — In: capability-gated entry, reuse of the END-010 dialog, tests. Out: the dialog and validation itself (END-010).

**Acceptance criteria**
- AC-1 Given a user with `measurement.record_body_comp`, Then '+ Record reading' is shown in the Lab & body-composition values card and opens the END-010 dialog for the patient.
- AC-2 Given a user without the capability (Dietitian), Then the button is not drawn and the server refuses with 403.
- AC-3 Given an Admin saves a reading, Then the card shows the value with source 'Recorded at clinic' only after the server confirms.
- AC-4 Given the ERP endpoint is not available, Then the button is hidden (never a fake success).
- AC-5 Given an out-of-scope patient, Then the server answers 403 OUT_OF_SCOPE and the UI shows the generic not-found state.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| existing: ENDO_READING_ADD_BUTTON | + Record reading | Button (END-010) |
| ADMIN_BODYCOMP_UNAVAILABLE_NOTE | Recording body composition isn't available yet. | Shown instead of the button only if the product owner wants an explanation (proposed) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-124-01 | Component | P1 | Admin with capability; stub | Open card | Button opens END-010 dialog | AC-1 |
| TC-ADM-124-02 | Authz | P0 | Dietitian | Open card; call save | No button; 403 | AC-2 |
| TC-ADM-124-03 | API | P1 | Stub success | Save a reading | Value and 'Recorded at clinic' after confirm | AC-3 |
| TC-ADM-124-04 | Component | P2 | Endpoint absent | Open card | Button hidden; no fake success | AC-4 |
| TC-ADM-124-05 | Authz | P0 | Other clinic patient | Call save | 403; not-found state | AC-5 |
| TC-ADM-124-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — Already delivered with END-010 and SHR-005: the Overview card 'Lab & body-composition values' shows '+ Record reading' for holders of `measurement.record_body_comp` (seen in the browser with the admin test account) and uses the same `portal.health.record_body_comp` route; ADM-032 adds the same two measurements to the Health data card of Profile & settings. No separate work was needed. Authorization and validation are covered by TC-END-010-* and TC-ADM-032-05/06.
