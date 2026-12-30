# SHR-009 — Medicines tab: Summary and Schedule

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (view-only for Dietitian; Endocrinologist adds Prescribe via slot) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-new-SHR-5 (Medication settings read: Ending soon period, Medicine slots) |
| Depends on | SHR-002, SHR-009c, SHR-011, FND-016, FND UI primitives (date picker, tabs) |
| FRD reference | Endo §4.11 (Summary, Schedule), §6.6; Dietitian (view-only); m5 §2–§3 |

**Progress (2026-12-14)** — Built against the ERP: `MedicinesTab` (Summary and Schedule) mounted on the Medicines tab of both portals. **The design decision changed:** the ERP computes the summary and the per-day schedule (`portal.medicines.summary`, `portal.medicines.day`, any date past or future), so the browser does not calculate with SHR-009c; routes `GET /api/patients/<id>/medicines/summary` and `…/medicines/day?date=` (shared helper `src/lib/auth/patient-read.ts`: same 404 for missing and out-of-scope, 503 on a bad response, no-store). Summary: ongoing count and names, next dose (the ERP's `summary` text), last prescription with the PDF chip (opens the viewer through the SHR-008 proxy), ending soon (period set by the ERP). Schedule: date input with previous/next/Today, date in the URL (`?date=`), invalid date falls back to today, groups by slot heading with the window, strength · frequency and form, empty text; no prescriptions at all shows one message and hides the Schedule. Each card has its own error and Try again. Tests TC-SHR-009-01, 04, 05, 06, 09, 11, 12, 13, 14. Open: confirm the ERP's `next_dose.summary` is the text without the "Next dose" prefix; the "Ending soon" setting error state is replaced by the ERP computing it; `medicinesTabActions` slot exists but END does not pass it yet; a medicine slot's form text is the ERP's; the 2-year date limit not enforced; live announcement of "N medicines due" not done; not checked in a browser. Dose history is SHR-009b.

**Description.** The first two sections of the Medicines tab. Summary answers 'what is the patient on, what is next, when was the last prescription and what ends soon'. Schedule shows the doses due on any date (past or future) grouped by Medicine slot, exactly as the patient sees them in the app, so a doctor can check an upcoming dose change. The tab is view-only here; doses change only by issuing a new prescription (END).

**Scope**
- In: Summary card, Schedule with date picker, previous/next arrows and Today, grouped list, empty states, 'Prescribe' slot (`medicinesTabActions`), loading/error, URL-synced date (`?date=YYYY-MM-DD`).
- Out: Dose history (SHR-009b), rule calculations (SHR-009c), Prescribe & Titrate (END), patient-app month calendar and week strip, medicine icon colours (not in staff FRD).

**Design decision.** The schedule is computed in the browser from the medicine course read model (steps, dosage times, slot master) with SHR-009c, so Summary, Schedule and Dose history cannot disagree. If the ERPNext contract (OD-1) offers a per-date schedule endpoint, the adapter may use it, but SHR-009c remains the cross-check in tests.

**Acceptance criteria**
- AC-1 Given the Medicines tab opens, Then Summary shows: 'Ongoing medicines' with the count and names (e.g. '2 · Semaglutide, Metformin'; none -> 'None'), 'Next dose' with the same text as the patient's Home card without the 'Next dose' prefix (e.g. 'After dinner · Metformin'; none -> '—'), 'Last prescription' as 'RX-YYYY-NNNN · DD MMM YYYY · <prescriber>' with a PDF chip, and 'Ending soon'.
- AC-2 Given Last prescription 'RX-2026-0042', issued 01 Dec 2026 by 'Dr Rao', Then the line reads 'RX-2026-0042 · 01 Dec 2026 · Dr Rao' and the chip 'RX-2026-0042.pdf' opens the shared viewer (FND-016).
- AC-3 Given Ending soon period N = 7 days and today 08 Dec 2026, Then medicines whose latest step ends 15 Dec or earlier (and not before today) are listed with the end date ('Semaglutide · ends 15 Dec'); a medicine ending 16 Dec is not listed; when none, 'None'.
- AC-4 Given a Dietitian (no `medicinesTabActions`), Then no Prescribe button exists; given an Endocrinologist, Then the slot renders END's 'Prescribe' button.
- AC-5 Given the Schedule, Then it shows a date picker with previous and next arrows and a 'Today' button; it opens on today (clinic timezone). Future dates are selectable (no upper bound beyond the date picker's sane limit of today + 2 years) so the doctor can check an upcoming dose change.
- AC-6 Given a date, Then medicines due are grouped by Medicine slot with headings like 'Morning · After breakfast (05:00 – 11:59)' and 'Night · After dinner (20:00 – 04:59)', in the slot order from the Medicine slots master; a medicine taken twice a day appears under each slot it is due in.
- AC-7 Given a row, Then it shows medicine, 'strength · frequency' (e.g. '500 mg · Twice daily') and the form label from the app (e.g. 'Weekly injection').
- AC-8 Given a weekly medicine with weekly day Wednesday, Then it appears only on Wednesdays within its step range (SHR-009c AC-8).
- AC-9 Given no doses on the selected date, Then 'No medicines are due on this date.' is shown.
- AC-10 Given the previous/next arrows or Today are pressed, Then the date changes by exactly one day / returns to today, the URL `date` param updates, and results change without a full reload; the 'Today' button is disabled when the selected date is today.
- AC-11 Given a patient with no prescriptions at all, Then the tab shows 'No medicines have been prescribed for this patient yet.' once (Summary shows 'None' values, Schedule hidden).
- AC-12 Given an invalid `date` param, Then it falls back to today without an error.
- AC-13 Given the Super-admin 'Ending soon' setting cannot be read, Then the Ending soon row shows an inline 'Couldn't load' state and the rest of the tab still works (no hard-coded default period).

**Checklist**
- [ ] Dev  [ ] Labels  [ ] Authorization (read-only; Prescribe slot is visibility only)  [ ] Audit (N/A)  [ ] Notifications (N/A)  [ ] API adapter (`getMedicineCourse`, `getMedicationSettings`, `getMedicineSlots`)  [ ] Accessibility (date picker keyboard, live region announcing 'N medicines due' on change)  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| MEDICINE_TAB_TITLE | Medicines | Tab heading |
| MEDICINE_SUMMARY_TITLE | Summary | Card title (proposed wording) |
| MEDICINE_SUMMARY_ONGOING_LABEL | Ongoing medicines | Row label |
| MEDICINE_SUMMARY_ONGOING_VALUE_LABEL | {count} · {names} | Row value |
| MEDICINE_SUMMARY_NONE_LABEL | None | Empty value |
| MEDICINE_SUMMARY_NEXT_DOSE_LABEL | Next dose | Row label |
| MEDICINE_SUMMARY_LAST_RX_LABEL | Last prescription | Row label |
| MEDICINE_SUMMARY_LAST_RX_VALUE_LABEL | {rxId} · {date} · {prescriber} | Row value (date 'DD MMM YYYY') |
| MEDICINE_SUMMARY_ENDING_SOON_LABEL | Ending soon | Row label |
| MEDICINE_SUMMARY_ENDING_SOON_VALUE_LABEL | {medicine} · ends {date} | Row value |
| MEDICINE_SUMMARY_SETTING_ERROR (proposed) | Couldn't load | Ending soon failure |
| MEDICINE_SCHEDULE_TITLE | Schedule | Section title |
| MEDICINE_SCHEDULE_PREVIOUS_ARIA | Previous day | Arrow |
| MEDICINE_SCHEDULE_NEXT_ARIA | Next day | Arrow |
| MEDICINE_SCHEDULE_TODAY_BUTTON | Today | Button |
| MEDICINE_SCHEDULE_DATE_ARIA | Select date | Date picker |
| MEDICINE_SCHEDULE_ROW_LABEL | {medicine} · {strength} · {frequency} | Row (strength · frequency per FRD) |
| MEDICINE_SCHEDULE_FORM_LABEL | {form} | Form shown in the app |
| MEDICINE_SCHEDULE_EMPTY | No medicines are due on this date. | Empty state |
| MEDICINE_SCHEDULE_ANNOUNCE_ARIA (proposed) | {count} medicines due on {date} | Live region |
| MEDICINE_EMPTY | No medicines have been prescribed for this patient yet. | Tab empty state (shared with SHR-009b) |
| existing: MEDICINE_NEXT_DOSE_*, MEDICINE_SLOT_*, MEDICINE_WHEN_*, MEDICINE_WEEKLY_DAY_LABEL (SHR-009c); PATIENT_RX_PDF_CHIP (SHR-008) | | |
| (Prescribe) | END-owned label passed through the slot | Endocrinologist |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-009-01 | Component | P0 | Semaglutide + Metformin ongoing; now 14:30 | Render Summary | '2 · Semaglutide, Metformin'; next dose 'After dinner · Metformin' | AC-1 |
| TC-SHR-009-02 | Component | P0 | Last RX-2026-0042, 01 Dec 2026, Dr Rao | Render; click chip | 'RX-2026-0042 · 01 Dec 2026 · Dr Rao'; viewer opens | AC-2 |
| TC-SHR-009-03 | Unit | P0 | N=7; today 08 Dec; latest ends 15 Dec, 16 Dec, 07 Dec | Ending soon list | Only the 15 Dec medicine: 'Semaglutide · ends 15 Dec'; others absent | AC-3 |
| TC-SHR-009-04 | Component | P0 | Dietitian vs Endo context | Render | No Prescribe for Dietitian (not in DOM); Endo shows slot | AC-4 |
| TC-SHR-009-05 | Component | P0 | Today = 2026-12-08 | Render Schedule | Opens 08 Dec; 'Today' disabled; picker allows 2027-01-15 | AC-5, AC-10 |
| TC-SHR-009-06 | Component | P0 | Fixture slots + Metformin BID | Render 09 Dec | 'Morning · After breakfast (05:00 – 11:59)' and 'Night · After dinner (20:00 – 04:59)' each with Metformin; slot order per master | AC-6 |
| TC-SHR-009-07 | Component | P1 | Metformin 500 mg Twice daily; Semaglutide 1.0 mg 'Weekly injection' | Render | Rows '500 mg · Twice daily' + form; Semaglutide row shows 'Weekly injection' | AC-7 |
| TC-SHR-009-08 | Component | P0 | Weekly Wednesday | View Wed 09 Dec, Thu 10 Dec | Present on Wed only | AC-8 |
| TC-SHR-009-09 | Component | P0 | Date with no doses | View | 'No medicines are due on this date.' | AC-9 |
| TC-SHR-009-10 | E2E | P1 | Page open | Click next, next, previous, Today | Date +1, +2, +1, today; URL `date` follows; no reload | AC-10 |
| TC-SHR-009-11 | Component | P1 | Patient with no prescriptions | Open tab | One message 'No medicines have been prescribed for this patient yet.'; Schedule hidden; Summary 'None' | AC-11 |
| TC-SHR-009-12 | Unit | P2 | `?date=2026-13-45`, `?date=abc` | Open | Falls back to today, no error | AC-12 |
| TC-SHR-009-13 | Component | P1 | Settings API 500 | Render | Ending soon shows 'Couldn't load'; Schedule and Summary others OK | AC-13 |
| TC-SHR-009-14 | Authz | P0 | Out-of-scope patient | Direct API/URL | Identical not-found | scope |
| TC-SHR-009-15 | A11y | P1 | Rendered | Keyboard: arrows, Today; screen reader | Controls labelled; live region '2 medicines due on 09 Dec 2026' | AC-10 |
| TC-SHR-009-16 | Unit | P1 | 21:00 Night dose; date boundary at midnight IST | View 08 Dec and 09 Dec around 00:30 IST | Correct day buckets (clinic TZ) | AC-5 |
| TC-SHR-009-LBL | Unit | P1 | none | Label check | Keys exist; no hard-coded text | all |

Status transition notes: clinical sign-off required (Summary and Schedule are the doctor's view of the patient's doses).

## Update (2026-12-30)
- The summary's next dose lists the slot with each strength when the ERP sends `next_dose.groups`. Test TC-SHR-009-20. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
