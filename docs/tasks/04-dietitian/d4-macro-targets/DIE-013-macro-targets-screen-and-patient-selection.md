# DIE-013 — Macro targets screen and patient selection

| Field | Value |
| ----- | ----- |
| Epic | D4 Macro targets |
| Portal | Dietitian |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | DIE-002, DIE-001 |
| FRD reference | Dietitian.txt 7, 7.1 |

**Description** — Page `/macro-targets` with subtitle, patient dropdown limited to consult-eligible patients, preselection from `?patient=` (from Diet tracking, Patient details, Consultations) and the page frame that hosts the fields (DIE-014), template (DIE-015), save (DIE-016) and charts (DIE-017).

**Acceptance criteria**
- AC-1 Given the page opened from the sidebar, Then the Patient dropdown lists only the dietitian's eligible patients (DIE-002), alphabetically, showing "Name · FXO-NNNN", with no patient selected and the fields disabled until a patient is chosen.
- AC-2 Given the page opened with `?patient=FXO-0042` from Adjust plan, Patient details or Consultations Open, Then that patient is preselected and fields load with the patient's current targets (or empty if none).
- AC-3 Given a selected patient, Then the subtitle reads "Anita Rao · targets drive the patient's food-log rings and compliance flags".
- AC-4 Given no patient chosen, Then the subtitle shows the generic text and Save is disabled (Patient is mandatory).
- AC-5 Given `?patient=` refers to an ineligible patient (no consult, other clinic), Then the blocked state is shown: for a no-consult care-team patient "Book a dietitian consult first — this patient uses the general RDA guide." with no editable fields; for out-of-scope patients the not-available message; the dropdown still works.
- AC-6 Given the user switches patient with unsaved changes, Then a confirmation "Discard unsaved changes?" appears; Cancel keeps the current patient.
- AC-7 Given no eligible patients, Then the dropdown shows an empty message and the page shows a guidance state.
- AC-8 Given session timeout, Then unsaved form data is discarded (FND-011) and the sign-in message is shown.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: DIE-002 on every read/write
- [ ] Audit: N/A (reads)
- [ ] Notifications: N/A
- [ ] API adapter: current target read (DIE-009 `getTargetHistory`)
- [ ] Accessibility: labelled combobox, focus moves to first field after choosing
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_TARGETS_TITLE | Macro targets | Page heading |
| DIET_TARGETS_SUBTITLE | {patient} · targets drive the patient's food-log rings and compliance flags | Subtitle with patient |
| DIET_TARGETS_SUBTITLE_NO_PATIENT | Choose a patient — targets drive the patient's food-log rings and compliance flags | Subtitle without patient |
| DIET_TARGETS_PATIENT_LABEL | Patient | Field |
| DIET_TARGETS_PATIENT_PLACEHOLDER | Select a patient | Placeholder |
| DIET_TARGETS_PATIENT_REQUIRED_ERROR | Select a patient. | Validation |
| DIET_TARGETS_PATIENT_OPTION | {patient} · {id} | Option |
| DIET_TARGETS_PATIENT_EMPTY | No patients with a dietitian consult yet. | Empty dropdown |
| DIET_TARGETS_DISCARD_TITLE | Discard unsaved changes? | Confirm title |
| DIET_TARGETS_DISCARD_BODY | Your changes to these targets have not been saved. | Confirm body |
| DIET_TARGETS_DISCARD_BUTTON | Discard | Confirm button |
| existing: DIET_CONSULT_REQUIRED_ERROR, DIET_PATIENT_NOT_AVAILABLE_ERROR (DIE-002), COMMON_BUTTON_CANCEL | — | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-013-01 | Component | P0 | 3 eligible patients, 1 non-consult in care team | Open from sidebar | Dropdown shows the 3, sorted, fields disabled | AC-1,4 |
| TC-DIE-013-02 | E2E | P0 | — | Open ?patient=FXO-0042 | Preselected; targets loaded | AC-2 |
| TC-DIE-013-03 | Component | P1 | Anita Rao selected | Read subtitle | "Anita Rao · targets drive the patient's food-log rings and compliance flags" | AC-3 |
| TC-DIE-013-04 | Authz | P0 | ?patient=FXO-0099 no consult; ?patient=FXO-0100 other clinic | Open each | Consult-required message and no fields; not-available message | AC-5 |
| TC-DIE-013-05 | E2E | P1 | Edit calories to 1600 unsaved | Switch patient; Cancel; then confirm Discard | Stays; then switches and form reset | AC-6 |
| TC-DIE-013-06 | Component | P2 | Zero eligible | Render | Empty message | AC-7 |
| TC-DIE-013-07 | E2E | P1 | Unsaved edit; idle 30 min | Wait | Signed out; message; reopening shows saved targets only | AC-8 |
| TC-DIE-013-LBL | Component | P1 | keys | Label check | Pass | all |

## Completed (2026-12-24)
- Page `/macro-targets` built (`macro-targets-screen.tsx`): patient dropdown ("Name · ID", alphabetical, from the ERP's consult list, first 50 patients), `?patient=` preselect (the Adjust plan button on Diet tracking links here), subtitle with the patient's name, blocked state with the ERP's rule for a patient without a dietitian consult, a not-available message for an out-of-scope patient, and a Discard unsaved changes? prompt when switching. If a dietitian has more than 50 consult patients the dropdown shows only the first 50 (the link still works for any patient). Tests TC-DIE-013-01 to 05. Not checked in a browser or against the real ERP.
