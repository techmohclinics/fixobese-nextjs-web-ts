# ADM-025 — Assessment Review and score tab

| Field | Value |
| ----- | ----- |
| Epic | A5 Onboarding assessment record (OASIS, 7 steps) |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-020, ADM-021, ADM-022, ADM-023, ADM-024, SHR-004, SHR-013 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 5.9 Review & Score; ERP guide portal.assessment.get (score, derived) |

**Description** — Last tab 'Review & score', laid out like the app's 'Review your answers'. Score Summary: score ring (%), total points 'N / M', risk band and 'All 7 domains' or 'Provisional — 6 & 7 blank'; calculated values BMI, waist-to-height ratio, SMI and HOMA-IR (`derived`). Domain Table with columns Domain (app section name), Score, Max, %, Source (`score.domains`). Review Answers: five cards each with an 'Edit' button that opens that tab: About you (Biological sex, Weight & height, Waist, Weight change, Weight-loss attempts); Your health (Conditions, Heart & stroke history); Daily habits (Mobility, Sleep, Eating control, Eating patterns, Physical activity, Alcohol); How you're feeling (Mood, Body image, Weight stigma, Readiness, Confidence (N of 5)); Daily life (Life areas (N of 5 answered), Overall quality of life (N of 5)). Unanswered items show '—'. Clinician Flags (staff only) from `score.flags` (examples in the FRD: BMI 35+, HbA1c in the diabetes range, HOMA-IR 2.5+, high visceral fat, a severe mood or body-image answer). Note: 'The patient sees the score, domain bars, main areas and the doctor-deferral line only — no specialists or treatment.' The score is calculated by the ERP only (`score` is null until sections 1–5 are complete or gender is not Male/Female); the portal never computes it. Domain 6 and 7 can come back with null points/max/percent (guide note): shown as '—'. Domain labels: the FRD names (ADM-027) differ from SHR-004's short domain labels; this screen follows the FRD.

**Scope** — In: summary, derived values, domain table, five review cards with Edit, clinician flags, null handling. Out: Score calculation and the score-over-time chart (SHR-004).

**Acceptance criteria**
- AC-1 Given sections 1–5 are complete and 6–7 are blank, When the tab renders, Then the ring shows the score %, 'N / M', the band and 'Provisional — 6 & 7 blank'; when all 7 are done it shows 'All 7 domains'.
- AC-2 Given `score` is null, When the tab renders, Then the summary shows '—' and the text 'The score appears when sections 1–5 are complete.'
- AC-3 Given `derived`, When rendered, Then BMI, waist-to-height ratio, SMI and HOMA-IR are shown (or '—' when null) and are never calculated in the browser.
- AC-4 Given the Domain Table, When rendered, Then it has columns Domain, Score, Max, % and Source with one row per domain; null domain values show '—'.
- AC-5 Given the Review Answers cards, When rendered, Then five cards list the items named in the FRD, unanswered items show '—', and each 'Edit' opens its tab.
- AC-6 Given `score.flags`, When rendered, Then Clinician Flags lists them under a 'staff only' heading and the patient-visibility note is shown.
- AC-7 Given the user lacks `assessment.view` (only `assessment.view_result`), When the tab renders, Then the answers cards are not shown (the ERP does not return answers) and only the score parts are.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_OASIS_REVIEW_TAB | Review & score | Tab |
| ADMIN_OASIS_SCORE_POINTS_LABEL | {points} / {max} | Total points |
| ADMIN_OASIS_SCORE_ALL_DOMAINS_BADGE | All 7 domains | Completeness badge |
| ADMIN_OASIS_SCORE_PROVISIONAL_BADGE | Provisional — 6 & 7 blank | Completeness badge |
| ADMIN_OASIS_SCORE_PENDING_EMPTY | The score appears when sections 1–5 are complete. | Empty summary |
| ADMIN_OASIS_DERIVED_BMI_LABEL | BMI | Calculated value |
| ADMIN_OASIS_DERIVED_WHTR_LABEL | Waist-to-height ratio | Calculated value |
| ADMIN_OASIS_DERIVED_SMI_LABEL | SMI | Calculated value |
| ADMIN_OASIS_DERIVED_HOMA_LABEL | HOMA-IR | Calculated value |
| ADMIN_OASIS_DOMAIN_TABLE_ARIA | Domain scores | Table aria-label |
| ADMIN_OASIS_DOMAIN_COLUMN_DOMAIN | Domain | Column |
| ADMIN_OASIS_DOMAIN_COLUMN_SCORE | Score | Column |
| ADMIN_OASIS_DOMAIN_COLUMN_MAX | Max | Column |
| ADMIN_OASIS_DOMAIN_COLUMN_PERCENT | % | Column |
| ADMIN_OASIS_DOMAIN_COLUMN_SOURCE | Source | Column |
| ADMIN_OASIS_REVIEW_ANSWERS_TITLE | Review answers | Section title |
| ADMIN_OASIS_REVIEW_EDIT_BUTTON | Edit | Card button |
| ADMIN_OASIS_REVIEW_COUNT_OF_5 | {n} of 5 | Card item |
| ADMIN_OASIS_FLAGS_TITLE | Clinician flags (staff only) | Section title |
| ADMIN_OASIS_PATIENT_SEES_NOTE | The patient sees the score, domain bars, main areas and the doctor-deferral line only — no specialists or treatment. | Note |
| existing: PATIENT_VALUE_NONE_LABEL | — | Unanswered |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-025-01 | API | P1 | score provisional true / false | Render | Provisional badge / 'All 7 domains' | AC-1 |
| TC-ADM-025-02 | Component | P1 | score null | Render | '—' and helper text | AC-2 |
| TC-ADM-025-03 | Unit | P0 | derived from server | Render; scan code | Values from derived; no scoring code in browser | AC-3 |
| TC-ADM-025-04 | Component | P1 | Domains 6,7 null | Render table | Columns; '—' for null | AC-4 |
| TC-ADM-025-05 | E2E | P1 | Answers present | Click Edit on Daily habits | Tab 3 opens | AC-5 |
| TC-ADM-025-06 | Component | P1 | 3 flags | Render | Flags listed; patient note shown | AC-6 |
| TC-ADM-025-07 | Authz | P0 | Only assessment.view_result | Render | No answers cards; score visible | AC-7 |
| TC-ADM-025-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-15)** — New `AssessmentReview` replaces the placeholder tab: score ring with points, band and the provisional / all-domains line (or a dash with the explanation when `score` is null), the four `derived` values (shown as the ERP sent them, dash when null), the domain table (Domain, Score, Max, %, Source; null values as a dash; Source from the section badge, clinic for 6 and 7), five answers cards (sections 1-5, answers from the ERP question list, ratings as 'N of 5', the grid collapsed to 'N of 5 answered') each with an Edit button that opens its tab, and the clinician flags with the patient-visibility note. Nothing is scored in the browser. Without `assessment.view` (new `canViewAnswers`) only the score parts show. The cards list every question of the section as the ERP returns it, which may differ slightly from the FRD item names. The score schema now reads `domains` and `flags`. Not checked in a browser.
