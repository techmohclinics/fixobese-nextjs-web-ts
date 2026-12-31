# END-009 — Patient details Endocrinologist actions

| Field | Value |
| ----- | ----- |
| Epic | E2 Patient details endocrinologist actions |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | SHR-002 (details shell), SHR-003..SHR-009, END-001 |
| FRD reference | Endocrinologist.txt 4, 4.1, 4.4, 4.11, 11 |

**Description** — Compose the shared Patient Details view for the Endocrinologist: the tabs (Overview, Activity, Medicines), the role actions (header 'Prescribe & Titrate', Prescriptions-card 'Prescribe', Medicines-tab 'Prescribe') and the view-only rules for everything else. Role-based action composition is explicit: shared sections receive an `actions` object built from the role; hiding is cosmetic, the server enforces.

**Scope** — In: action composition for Endocrinologist, pre-selected navigation to Prescribe, tab wiring, '← Patients' back behaviour, view-only guarantees for OASIS/labs/care team/visits. Out: shared sections (SHR), Activity (END-011), reading (END-010), package (END-012).

**Acceptance criteria**
- AC-1 Given Patient Details opens from My Patients, Consultations, Wellbeing flags or a notification, Then it opens on Overview with tabs Overview, Activity, Medicines and the subtitle 'The same view for every role — actions depend on who you are.' (existing PATIENT_*).
- AC-2 Given the header, Then it shows a 'Prescribe & Titrate' button which opens Prescribe & Titrate with this patient pre-selected (END-013) under breadcrumb 'Clinical / Prescribe'.
- AC-3 Given the Prescriptions card (4.4) and the Medicines tab (4.11), Then each shows a 'Prescribe' button doing the same; 'See dose history' opens the Medicines tab.
- AC-4 Given the Endocrinologist views the page, Then no edit controls exist for care team, upcoming visits, OASIS answers, lab values, Fittr values or adherence; Records is view-only; the comment box and 'Comment' button are present ('Type a comment first' on empty, owned by SHR-007).
- AC-5 Given '← Patients', Then it returns to the previous list (My Patients, Consultations, Flags) preserving its filters.
- AC-6 Given a Dietitian or Personal trainer opens the same patient, Then none of the three Prescribe buttons render (composition per role verified here).
- AC-7 Given an inactive patient, Then the Prescribe buttons remain available (inactive patients keep history and app access) — proposal, OD-new-9a for clinic confirmation.
- AC-8 Given the patient is outside the clinic scope, Then the page shows not-found and no sub-request returns data.
- AC-9 Given any role action here (reading, package, comment), Then it uses the endpoints in END-029 and fails closed on a 403.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit (n/a)  [ ] Notifications (n/a)  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_PATIENT_PRESCRIBE_TITRATE_BUTTON | Prescribe & Titrate | Header button |
| ENDO_PATIENT_PRESCRIBE_BUTTON | Prescribe | Prescriptions card and Medicines tab |
| ENDO_PATIENT_PRESCRIBE_ARIA | Prescribe for {patient} | Aria-label on all three |
| existing | PATIENT_DETAILS_* (tabs, subtitle, header, back), MEDICINE_* (See dose history) | SHR |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-009-01 | E2E | P1 | Open from Flags, Consultations, notification | Open | Overview first; 3 tabs; subtitle | AC-1 |
| TC-END-009-02 | E2E | P0 | Patient FXO-0012 | Click 'Prescribe & Titrate' | Prescribe opens with FXO-0012 selected | AC-2 |
| TC-END-009-03 | Component | P1 | Medicines tab, prescriptions card | Click each 'Prescribe' / 'See dose history' | Navigates to Prescribe / Medicines tab | AC-3 |
| TC-END-009-04 | Component | P0 | Endocrinologist view | Inspect DOM | No edit controls for care team, OASIS, labs, visits; empty comment shows 'Type a comment first' | AC-4 |
| TC-END-009-05 | Component | P2 | Came from filtered list | Click '← Patients' | List with prior filter | AC-5 |
| TC-END-009-06 | Authz | P0 | Dietitian and Trainer sessions | Open same patient | No Prescribe buttons; POST prescription 403 | AC-6 |
| TC-END-009-07 | Component | P2 | Inactive patient | Open | Prescribe buttons present | AC-7 |
| TC-END-009-08 | Authz | P0 | Other-clinic patient | Open by URL | Not-found; no data calls | AC-8 |
| TC-END-009-09 | API | P1 | Revoked permission | Post comment | 403 mapped to ERR_FORBIDDEN | AC-9 |
| TC-END-009-LBL | Component | P1 | Labels | Label check | Pass | all |

**Progress notes (2026-12-16)** — Added the Endocrinologist's Prescribe buttons: 'Prescribe & Titrate' in the patient header (a link to Prescribe with the patient chosen), 'Prescribe' and 'See dose history' in the Prescriptions card (Prescribe only when the ERP says `can_prescribe`; See dose history switches to the Medicines tab), and an aria-label 'Prescribe for <patient>' on all of them including the Medicines tab's button. The header button shows when the user holds `prescription.issue` in the Endocrinologist portal; it can show for someone the ERP later says cannot prescribe (no linked practitioner), in which case the Prescribe screen explains it. Other roles get none of the buttons. Inactive patients keep them (OD-new-9a proposal). Tests cover each button, the absence without the capability, no edit controls on the Care team card, and the inactive patient. Not covered: '← Patients' keeping the list filters (AC-5) is the existing back behaviour of the shell; replayed prescription POSTs for other roles are the ERP's 403.

## Update (2026-12-30)
- **Profile & settings tab hidden for the Endocrinologist** (FRD 4 lists only Overview, Activity and Medicines). Other roles keep it; the Package card already sits on Overview for the Endocrinologist (FRD 4.13). My Patients has no tabs, so nothing changed there. Test TC-END-009-30.
- **Loading without a jump.** Patient details shows a placeholder shaped like the page (header, tab bar, cards) instead of a three-column table, and every card or section that loads its own data (Prescriptions, Package, Comments, Medicines summary, schedule and dose history, Activity day, week, plan and summary, and the other cards on the other tabs) now shows lines while it waits, where it used to be an empty box that grew. Lists (My Patients and every list built on the shared list screen) keep the rows already on screen, dimmed, while the next page or a search loads, and only the first load shows the skeleton (the footer count no longer drops to 0 in between). Tests TC-END-009-31, TC-END-009-32, TC-FND-013-12. Not checked in a browser: the layout jump itself should be looked at on a slow connection.
- **FRD 4 check:** see the list in the reply of 2026-12-30: strings, tab list, tags, bars, thresholds and validations match; differences are "Past plans" shown as a list, not a table with columns, and a client-side band fallback. Not checked against the real ERP.

