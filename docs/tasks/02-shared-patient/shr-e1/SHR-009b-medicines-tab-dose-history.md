# SHR-009b — Medicines tab: Dose history

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (view-only for Dietitian; also reused below the Prescribe & Titrate form by END, Endo §6.7) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | SHR-009, SHR-009c, SHR-011, FND-016 |
| FRD reference | Endo §4.11 (Dose History), §6.7; m5 §4, §5 |

**Progress (2026-12-14)** — Built against the ERP: `DoseHistory` (exported, own data load) from `portal.medicines.history` through `GET /api/patients/<id>/medicines/history?status=`, mounted under Schedule on the Medicines tab. Chips All/Ongoing/Finished/Stopped are a radio group and the ERP filters; one card per medicine (name, form, status badge, the ERP's stop line), steps oldest first with the ERP's own dates, length, dose, change label and "when to take", prescriber, "Starts …" for a future step, the current step highlighted and marked "Current step" for screen readers, and a PDF chip per step through the SHR-008 proxy; empty and error states; read only. Tests TC-SHR-009b-01, 02, 04, 05, 09, 10, 13, 14. Open: texts (dates, length, change label, stop reason line) are the ERP's, not built from SHR-009c labels; card order is the ERP's (ongoing first, then name; the task proposed latest step date); the stop line is shown as sent; END has not mounted the component yet; not checked in a browser.

**Description.** One card per medicine showing every dose step, oldest first, with dates and length, dose and frequency, the patient's change label, when to take (and weekly day), prescriber and the PDF chip of the prescription that created the step. Filter chips All / Ongoing / Finished / Stopped. The component is exported so END can mount the same Dose history under the Prescribe form without copying it.

**Scope**
- In: chip filter, medicine cards (medicine, app form label, status badge), step rows, current-step highlight, 'Starts DD MMM', Stopped details, PDF chips, empty states.
- Out: calculations (SHR-009c), prescribing, patient-app timeline order (newest first) and its 'finished 14 Nov' wording.

**Design decisions** (confirm with BA): cards are ordered Ongoing first, then by latest step start date descending; step rows are oldest first (Endo §4.11, differs from the app).

**Acceptance criteria**
- AC-1 Given the Dose history section, Then filter chips 'All' (default), 'Ongoing', 'Finished', 'Stopped' are shown (single select) and each filters per SHR-009c AC-14; counts are not required.
- AC-2 Given a medicine card, Then it shows the medicine name, the form label shown in the app (e.g. 'Weekly injection', 'Tablet') and a status badge: Ongoing (blue), Finished (grey), Stopped (red).
- AC-3 Given a Stopped medicine, Then the card shows 'Stopped on 14 Nov · Side effects · Dr Rao' ('Stopped on DD MMM · <reason> · <prescriber>') where reason is one of Course completed, Side effects, Not effective, Patient request, Other (label mapped from the server code).
- AC-4 Given steps, Then rows are ordered oldest first; each shows: dates and length ('01 – 28 Jul 2026 · 4 weeks'), dose · frequency ('0.25 mg · once a week'), the change label ('Starting dose', 'Dose increased', 'Dose decreased', 'Same dose'), 'When to take' and weekly day ('After food · every Wednesday'; weekly day only for weekly dosages), prescriber, and the PDF chip 'RX-YYYY-NNNN.pdf' of the prescription that created the step.
- AC-5 Given today 08 Dec 2026 and a step 26 Nov – 23 Dec 2026, Then that step of an Ongoing medicine is highlighted (and marked 'Current' for screen readers); earlier steps are not.
- AC-6 Given a step starting 15 Dec 2026, Then it is labelled 'Starts 15 Dec' and is not highlighted as current.
- AC-7 Given a Finished or Stopped medicine, Then no step is highlighted (SHR-009c rule 5).
- AC-8 Given a PDF chip is clicked, Then the shared viewer (FND-016) opens that prescription's PDF.
- AC-9 Given no medicines at all, Then 'No medicines have been prescribed for this patient yet.' is shown; given a chip with no matches, Then 'No ongoing medicines', 'No finished medicines' or 'No stopped medicines' (proposed for Stopped) with 'Prescriptions from your clinic show here.' (app wording).
- AC-10 Given a Dietitian, Then the section is view-only: no edit, stop, or prescribe controls; given the section embedded in END's Prescribe screen, Then the same component renders with identical data.
- AC-11 Given the 'Medicine' history includes inactive medications in the master, Then they still appear in the history (an inactive medication is only blocked from new prescriptions).
- AC-12 Given a Stop line, Then it does not render as a dose step; the stop information is on the card only.

**Checklist**
- [ ] Dev  [ ] Labels  [ ] Authorization (read-only; PDF access server-checked)  [ ] Audit (N/A)  [ ] Notifications (N/A)  [ ] API adapter (`getMedicineCourse`, reuses SHR-009)  [ ] Accessibility (chips radio group, cards as articles with headings, highlighted step has text 'Current')  [ ] Responsive (rows stack <768 px)  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| MEDICINE_HISTORY_TITLE | Dose history | Section title |
| MEDICINE_HISTORY_FILTER_ALL_CHIP | All | Chip |
| MEDICINE_HISTORY_FILTER_ONGOING_CHIP | Ongoing | Chip |
| MEDICINE_HISTORY_FILTER_FINISHED_CHIP | Finished | Chip |
| MEDICINE_HISTORY_FILTER_STOPPED_CHIP | Stopped | Chip |
| MEDICINE_HISTORY_FILTERS_ARIA | Filter dose history | Chip group |
| MEDICINE_HISTORY_MEDICINE_LABEL | {medicine} · {form} | Card header |
| MEDICINE_HISTORY_STOPPED_LABEL | Stopped on {date} · {reason} · {prescriber} | Stopped line |
| MEDICINE_HISTORY_STOP_REASON_COMPLETED_LABEL | Course completed | Reason |
| MEDICINE_HISTORY_STOP_REASON_SIDE_EFFECTS_LABEL | Side effects | Reason |
| MEDICINE_HISTORY_STOP_REASON_NOT_EFFECTIVE_LABEL | Not effective | Reason |
| MEDICINE_HISTORY_STOP_REASON_PATIENT_REQUEST_LABEL | Patient request | Reason |
| MEDICINE_HISTORY_STOP_REASON_OTHER_LABEL | Other | Reason |
| MEDICINE_HISTORY_DOSE_LABEL | {dose} · {frequency} | Step dose line |
| MEDICINE_HISTORY_WHEN_LABEL | {when} · {weekly} | When to take + weekly day (weekly part omitted if not weekly) |
| MEDICINE_HISTORY_WHEN_ONLY_LABEL | {when} | When to take without weekly day |
| MEDICINE_HISTORY_PRESCRIBER_LABEL | Prescribed by {prescriber} | Step prescriber |
| MEDICINE_HISTORY_CURRENT_ARIA | Current step | Highlighted step |
| MEDICINE_HISTORY_EMPTY_ALL | No medicines have been prescribed for this patient yet. | existing: MEDICINE_EMPTY (SHR-009) |
| MEDICINE_HISTORY_EMPTY_ONGOING | No ongoing medicines | Filter empty |
| MEDICINE_HISTORY_EMPTY_FINISHED | No finished medicines | Filter empty |
| MEDICINE_HISTORY_EMPTY_STOPPED (proposed) | No stopped medicines | Filter empty |
| MEDICINE_HISTORY_EMPTY_HINT | Prescriptions from your clinic show here. | Filter empty hint |
| existing: MEDICINE_STATUS_*_BADGE, MEDICINE_CHANGE_*_LABEL, MEDICINE_STEP_*, MEDICINE_WHEN_*, MEDICINE_WEEKLY_DAY_LABEL (SHR-009c); PATIENT_RX_PDF_CHIP (SHR-008) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-009b-01 | Component | P0 | 4 medicines (2 Ongoing, 1 Finished, 1 Stopped) | Click each chip | All 4; Ongoing 2; Finished 1 (stopped excluded); Stopped 1 | AC-1 |
| TC-SHR-009b-02 | Component | P0 | Semaglutide (Weekly injection) ongoing | Render | Name, 'Weekly injection', blue 'Ongoing'; Metformin 'Tablet' grey 'Finished'; stopped red | AC-2 |
| TC-SHR-009b-03 | Component | P0 | Ondansetron stopped 14 Nov, reason 'side_effects', Dr Rao | Render | 'Stopped on 14 Nov · Side effects · Dr Rao' | AC-3 |
| TC-SHR-009b-04 | Component | P0 | Semaglutide steps 0.25 mg 01–28 Jul, 0.5 mg 29 Jul–25 Aug, 1.0 mg 26 Aug–22 Sep (weekly Wed, After food) | Render | Order oldest first; '01 – 28 Jul 2026 · 4 weeks'; '0.25 mg · once a week'; 'Starting dose', 'Dose increased', 'Dose increased'; 'After food · every Wednesday'; prescriber; chip per step | AC-4 |
| TC-SHR-009b-05 | Component | P0 | today 08 Dec 2026, step 26 Nov–23 Dec | Render | Step highlighted + accessible 'Current step'; others not | AC-5 |
| TC-SHR-009b-06 | Component | P1 | Next step starts 15 Dec | Render | 'Starts 15 Dec'; not highlighted | AC-6 |
| TC-SHR-009b-07 | Component | P1 | Finished and Stopped medicines | Render | No highlighted step | AC-7 |
| TC-SHR-009b-08 | E2E | P1 | Viewer available | Click chip 'RX-2026-0031.pdf' | Viewer shows that prescription | AC-8 |
| TC-SHR-009b-09 | Component | P1 | No medicines; filter Ongoing with none; Stopped with none | Render | 'No medicines have been prescribed for this patient yet.'; 'No ongoing medicines' + hint; 'No stopped medicines' + hint | AC-9 |
| TC-SHR-009b-10 | Component | P0 | Dietitian context; Endo embed | Render | Dietitian: zero action controls; Endo embed: same data and same markup | AC-10 |
| TC-SHR-009b-11 | Component | P2 | Medication inactive in master | Render | History still shown | AC-11 |
| TC-SHR-009b-12 | Component | P1 | Course with Stop line | Render | Stop not rendered as step; card shows Stopped line only | AC-12 |
| TC-SHR-009b-13 | Authz | P0 | Out-of-scope patient | Direct API | Not-found parity | scope |
| TC-SHR-009b-14 | Component | P1 | API 500 | Render | Section error + Try again | error state |
| TC-SHR-009b-15 | A11y | P1 | Rendered | Keyboard/screen reader | Chips as radio group; each card has heading; current step announced | AC-1, AC-5 |
| TC-SHR-009b-LBL | Unit | P1 | none | Label check | Keys exist; no hard-coded text | all |

Status transition notes: clinical sign-off required with SHR-009 (dose history is a clinical record).
