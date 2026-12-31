# END-022 — Current prescriptions and dose history below the form

| Field | Value |
| ----- | ----- |
| Epic | E3 Prescribe & Titrate |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | SHR-008 (prescriptions card), SHR-009 (medicines tab/dose history), END-013 |
| FRD reference | Endocrinologist.txt 6.7, 4.4, 4.11 |

**Progress (2026-12-15)** — Built: the Prescribe screen now mounts the existing Prescriptions card (RX chips, current medicines) and Dose history (filter chips, cards, steps) under the form, a no-patient placeholder, the note "History only — the system never suggests a dose.", and a reload of both from the server after an issue (they are remounted, nothing is added optimistically). Each section loads on its own, so a failure shows its own Try again and the form keeps working. Clicking an RX chip opens the PDF viewer. Tests TC-END-022-05, 06 (the card and history internals are tested under SHR-008 and SHR-009b; here they are stubbed). The current-step highlight, "Starts DD MMM", step labels and the Stopped line come from the ERP texts those components already show. Not checked in a browser or against the real ERP.

**Description** — Below the form, show for the selected patient the same Prescriptions card (RX PDF chips, current medicines with status tags) and Dose history (one card per medicine, steps oldest first, status badge) as on Patient Details. The latest step is marked 'current' and highlighted; a later step shows 'Starts DD MMM'. This view is history only: the system never suggests a dose.

**Scope** — In: composing SHR-008/SHR-009 components in the Prescribe page, refresh after issue and after patient change, no-patient placeholder. Out: component internals (SHR).

**Acceptance criteria**
- AC-1 Given a patient is selected, Then the Prescriptions card (chips 'RX-YYYY-NNNN.pdf', current medicines: medicine, strength and frequency, issue date DD MMM, prescriber, status tag Ongoing blue / Finished grey / Stopped red, step dates 'DD MMM – DD MMM YYYY') and the Dose history (filter chips All, Ongoing, Finished, Stopped; cards with steps) render below the form.
- AC-2 Given each medicine card, Then steps are oldest first with dates and length ('01 – 28 Jul 2026 · 4 weeks'), dose · frequency ('0.25 mg · once a week'), the patient label ('Starting dose', 'Dose increased', 'Dose decreased', 'Same dose'), When to take and weekly day, prescriber and the RX chip.
- AC-3 Given the latest step, Then it is marked 'current' and highlighted; a step that starts later shows 'Starts DD MMM' (for example 'Starts 20 Dec') instead of current.
- AC-4 Given a Stopped medicine, Then it shows 'Stopped on DD MMM · <reason> · <prescriber>' and a red badge.
- AC-5 Given an issue succeeds, Then both sections refresh from the server (not optimistic) and show the new RX chip and steps; given the patient changes, they reload for the new patient; no patient shows a placeholder.
- AC-6 Given the section, Then it is read-only; there is no control that edits a step or suggests a dose.
- AC-7 Given no prescriptions, Then 'No medicines have been prescribed for this patient yet.' (existing); given a load error, Then an inline error with Retry and the form still works.
- AC-8 Given clicking an RX chip, Then the PDF viewer (END-020) opens.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (scope)  [ ] Audit (n/a)  [ ] Notifications (n/a)  [ ] API adapter (SHR-011)  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_PRESCRIBE_HISTORY_PLACEHOLDER | Select a patient to see their current prescriptions and dose history. | Placeholder (proposed) |
| ENDO_PRESCRIBE_HISTORY_NO_SUGGESTION_NOTE | History only — the system never suggests a dose. | Note (proposed) |
| existing | MEDICINE_* (current, Starts {date}, status badges, step labels, Stopped on, empty state), PATIENT_PRESCRIPTIONS_* (SHR-008/009) | History |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-022-01 | Component | P1 | Patient with 2 RX, 3 medicines | Open page | Chips, current medicine rows, 4 filter chips, cards | AC-1 |
| TC-END-022-02 | Component | P1 | Semaglutide 01 – 28 Jul 2026 0.25 mg + later steps | Render | Steps oldest first with length and labels | AC-2 |
| TC-END-022-03 | Component | P0 | Step starting 20 Dec (today 8 Dec) | Render | 'Starts 20 Dec'; earlier step 'current' highlighted | AC-3 |
| TC-END-022-04 | Component | P1 | Stopped Metformin | Render | 'Stopped on 15 Oct · Side effects · Dr Mehta', red badge | AC-4 |
| TC-END-022-05 | E2E | P0 | Issue Rx | After success | New chip and step appear after refetch; changing patient reloads; none shows placeholder | AC-5 |
| TC-END-022-06 | Component | P2 | Inspect | Search controls | No edit or suggestion control | AC-6 |
| TC-END-022-07 | Component | P1 | Empty patient / history API 500 | Render | Empty message; error with Retry, form usable | AC-7 |
| TC-END-022-08 | E2E | P1 | Chip | Click | Viewer opens | AC-8 |
| TC-END-022-LBL | Component | P1 | Labels | Label check | Pass | all |
