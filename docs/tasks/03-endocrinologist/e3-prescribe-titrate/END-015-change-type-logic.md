# END-015 — Change type logic

| Field | Value |
| ----- | ----- |
| Epic | E3 Prescribe & Titrate |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | Clinical sign-off on strength comparison and unit handling |
| Depends on | END-014, END-023 |
| FRD reference | Endocrinologist.txt 6.2 (Change), 6.3 (Change Type) |

**Progress (2026-12-15)** — Built: `suggestChange` and `compareStrength` in `src/lib/prescribing/calc.ts` (numeric with mcg/mg/g conversion; mg, ml and IU are never mixed; unparseable gives no suggestion), preselection, manual choice sticks while "suggested change" follows the strength, Stop with Reason and an "Other" text, "Patient sees: …" helper. The current strength is read from the ERP dose text (e.g. "0.5 mg · once a week"); this assumes the ERP text starts with the strength (confirm with the ERP). Tests: `src/components/prescribe/__tests__/prescribe-screen.test.tsx`, `src/lib/prescribing/calc.test.ts`, `src/lib/prescribing/prescribing-routes.test.ts`. Not checked in a browser or against the real ERP.

**Description** — Per row 'Change' dropdown: Start, Step-up, Maintain, Step-down, Stop. It is pre-selected by comparing the newly chosen strength with the current step: higher -> Step-up, lower -> Step-down, equal -> Maintain, no ongoing course -> Start. The doctor can override. When Stop is selected a Reason dropdown appears. The patient-facing label of each type: Start 'Starting dose', Step-up 'Dose increased', Step-down 'Dose decreased', Maintain 'Same dose', Stop (no dose; 'Stopped on <date>').

**Scope** — In: strength comparison (number + unit), preselection, override, Stop reason, suggestion text. Out: rule enforcement of invalid combinations (END-017), persistence (END-019).

**Acceptance criteria**
- AC-1 Given no ongoing course, When a Medication is chosen, Then Change is 'Start'.
- AC-2 Given an ongoing step of 0.5 mg, When the new strength is 1.0 mg / 0.25 mg / 0.5 mg, Then Change is Step-up / Step-down / Maintain respectively.
- AC-3 Given strengths with units, Then comparison is numeric after unit normalisation (1 g = 1000 mg = 1,000,000 mcg); '0.25 mg' < '0.5 mg' < '1.0 mg' < '2 mg'; '500 mcg' < '1 mg'; '10 mg' > '9.5 mg' (not string order); units that cannot be compared (mg vs ml vs IU) or unparseable strengths give no preselection and the doctor must choose (OD-new-5c).
- AC-4 Given the doctor selects a Change value manually, Then it is kept when the strength changes afterwards (manual override sticks), while the 'suggested change' text in the Current line keeps following the strength; resetting the row clears the override.
- AC-5 Given Stop is selected, Then a mandatory Reason dropdown appears with Course completed, Side effects, Not effective, Patient request, Other; leaving Stop hides and clears the reason.
- AC-6 Given Stop is selected, Then Strength, Dosage and Duration stay required per FRD 6.5 and are pre-filled from the current step; the end-date preview is not shown for a Stop row (open question OD-new-14: whether Dosage/Duration may be relaxed for Stop and whether 'Other' needs free text).
- AC-7 Given the patient-facing label, Then the row shows a read-only helper 'Patient sees: Dose increased' (and the other four mappings; Stop 'Stopped on <start date>').
- AC-8 Given the Change dropdown, Then all five options always remain selectable (the doctor can override); incompatible choices are rejected by END-017, not hidden.
- AC-9 Given a medicine with a future-starting step only, Then it counts as ongoing (END-023) and preselection compares against that step.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (n/a)  [ ] Audit (n/a)  [ ] Notifications (n/a)  [ ] API adapter (n/a)  [ ] Accessibility  [ ] Responsive  [ ] Tests written (heavy unit)  [ ] Docs (comparison rules)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_PRESCRIBE_CHANGE_START | Start | Option |
| ENDO_PRESCRIBE_CHANGE_STEP_UP | Step-up | Option |
| ENDO_PRESCRIBE_CHANGE_MAINTAIN | Maintain | Option |
| ENDO_PRESCRIBE_CHANGE_STEP_DOWN | Step-down | Option |
| ENDO_PRESCRIBE_CHANGE_STOP | Stop | Option |
| ENDO_PRESCRIBE_CHANGE_PLACEHOLDER | Select change | Placeholder (proposed) |
| ENDO_PRESCRIBE_PATIENT_SEES | Patient sees: {label} | Helper (proposed) |
| ENDO_PRESCRIBE_STOP_REASON_LABEL | Reason | Stop reason field |
| ENDO_PRESCRIBE_STOP_REASON_PLACEHOLDER | Select reason | Placeholder (proposed) |
| ENDO_PRESCRIBE_STOP_REASON_COURSE_COMPLETED | Course completed | Option |
| ENDO_PRESCRIBE_STOP_REASON_SIDE_EFFECTS | Side effects | Option |
| ENDO_PRESCRIBE_STOP_REASON_NOT_EFFECTIVE | Not effective | Option |
| ENDO_PRESCRIBE_STOP_REASON_PATIENT_REQUEST | Patient request | Option |
| ENDO_PRESCRIBE_STOP_REASON_OTHER | Other | Option |
| existing | MEDICINE_STEP_LABEL_START ('Starting dose'), _STEP_UP ('Dose increased'), _STEP_DOWN ('Dose decreased'), _MAINTAIN ('Same dose'), MEDICINE_STOPPED_ON | Patient-facing labels (SHR-009) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-015-01 | Unit | P0 | No ongoing course | Select Metformin 500 mg | 'Start' | AC-1 |
| TC-END-015-02 | Unit | P0 | Current 0.5 mg | New 1.0 / 0.25 / 0.5 mg | Step-up / Step-down / Maintain | AC-2 |
| TC-END-015-03 | Unit | P0 | Comparator | '10 mg' vs '9.5 mg'; '500 mcg' vs '1 mg'; '0.25 mg' vs '0.5 mg'; '1 g' vs '1000 mg' | greater; lower; lower; equal (Maintain) | AC-3 |
| TC-END-015-04 | Unit | P0 | Comparator | '5 ml' vs '5 mg'; 'one tablet' vs '1 tablet' | Not comparable -> no preselection, doctor must choose | AC-3 |
| TC-END-015-05 | Component | P0 | Preselected Step-up | Doctor sets Maintain then changes strength | Maintain stays; suggestion text updates | AC-4 |
| TC-END-015-06 | Component | P0 | Stop chosen | Open Reason | 5 options exactly; hidden and cleared when switching to Maintain | AC-5 |
| TC-END-015-07 | Component | P1 | Ongoing 1.0 mg, Stop | Inspect row | Strength/Dosage/Duration prefilled from current step; no end preview | AC-6 |
| TC-END-015-08 | Component | P1 | Each change value | Select | Helper shows 'Patient sees: Starting dose / Dose increased / Same dose / Dose decreased' and 'Stopped on <date>' | AC-7 |
| TC-END-015-09 | Component | P1 | Row | Open Change | 5 options all selectable regardless of preselection | AC-8 |
| TC-END-015-10 | Unit | P1 | Only a step starting 2026-12-20 exists (today 2026-12-08) | Compare | Treated as ongoing; Step-up/Down/Maintain compare against it | AC-9 |
| TC-END-015-LBL | Component | P1 | Labels | Label check | Pass | all |
