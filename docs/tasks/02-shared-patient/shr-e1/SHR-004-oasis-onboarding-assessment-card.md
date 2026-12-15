# SHR-004 — OASIS onboarding assessment card

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (read-only for Endocrinologist and Dietitian) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (OD-new-SHR-9: 'Provisional' label and re-take cadence, non-blocking) |
| Depends on | SHR-002, SHR-013, SHR-011, FND UI primitives (chart wrapper) |
| FRD reference | Endo §4.5, §9.6; Dietitian §5.1; Onboarding FRD (m6) §13.1–§13.5 |

**ERP guide v2 (2026-12-15)** — The overview's assessment card now also has `round`, `last_retake_at`, `next_retake_due` and `history` ("Score over time", with `change`); `portal.assessment.history` returns the same rows with domains. The card can show the re-take date and the history instead of waiting for an endpoint. Not built yet.

**Progress (2026-12-14)** — Built: `AssessmentCard` on the Overview tab from the `assessment` object of `portal.patient.overview`: status badge, large score with band word, "Onboarded DD MMM" (the submitted date), the note, seven domain bars as meters with printed values and the 25 %/50 % colours, "Not entered" for domain 6/7 with no value, empty state, no edit controls. Tests TC-SHR-004-03, 06, 07, 09, 12, 14. **Score over time table, chart, last re-take and next mandatory re-take (AC-4, 5, 10, 11) are built against DUMMY data**: the ERP card has only the latest assessment, so the server route adds `src/lib/patient/fixtures/assessment-history.ts` only when `DEMO_ASSESSMENT_HISTORY=true` (off by default; tests TC-SHR-004-04, 10, 11). To go live: ask the ERP team for a history endpoint (or re-take dates), map it into `AssessmentCard.history` / `nextRetakeAt`, delete the fixture and the flag. Not done: AC-13 boundary test (covered by SHR-013), per-card error state.

**Description.** Read-only summary of the 7-step onboarding assessment and obesity score: status, score with band, dates, seven domain bars, and a score-over-time table with a small line chart. The score and all domain values are calculated by the backend; this card only displays them.

**Scope**
- In: status badge, large score (0–100) labelled 'Obesity Score' with band, 'Onboarded DD MMM · Last re-take DD MMM', 'Next mandatory re-take: DD MMM', seven domain bars, history table (newest first), line chart, card note, loading/empty/error.
- Out: editing answers (Admin), scoring logic (backend), patient-app score screens, Referral card (END).

**Acceptance criteria**
- AC-1 Given the card renders, Then the note 'Steps 1–5 are filled by the patient in the app and they can update them any time. Steps 6–7 (body composition, labs) are entered by the clinic. Admin and super-admin can edit all 7.' is shown, and no edit control exists (the Endocrinologist and Dietitian cannot edit assessment answers).
- AC-2 Given status values, Then the same badges as the list are used: 'Onboarding complete' (green), 'Pending clinic · 6–7' (amber), 'Awaiting patient (N/5)' (grey). (Endo FRD wording 'Complete' for this card is covered by the same badge component; see Open question 1.)
- AC-3 Given steps 1–5 are complete with 38 of 77 points (49%), Then the large figure shows '49' labelled 'Obesity Score' with 49% and the band 'Moderate' (blue). Given steps 1–5 are not complete, Then the score area shows '—' and no band.
- AC-4 Given onboarded 2026-07-14 and last re-take 2026-10-14, Then the card shows 'Onboarded 14 Jul · Last re-take 14 Oct' and 'Next mandatory re-take: 14 Oct' (3 calendar months after onboarding, per Endo FRD 4.5). Given no re-take yet, Then only 'Onboarded 14 Jul' is shown (no 'Last re-take') together with 'Next mandatory re-take: 14 Oct'.
- AC-5 Given 31 Aug onboarding, Then next mandatory re-take is computed with calendar-month clamping (30 Nov), not 31 Nov; the value shown is whatever `nextMandatoryRetakeAt` the backend returns, and the front-end formatter is only a fallback (backend wins on mismatch).
- AC-6 Given the seven domains, Then bars appear in this order with these maxima: Body & weight history (15), Comorbidities (11), Lifestyle & eating (18), Mental health (14), Quality of life (19), Body composition (up to 20), Metabolic labs (up to 24). Each bar length = domain score / domain max.
- AC-7 Given bar percentages p (computed on the unrounded ratio), Then colour is green when p <= 25%, orange when 25% < p <= 50%, red when p > 50%. Examples: 4/15 = 26.7% orange; 11/15 = 73% red; exactly 25% (e.g. 5/20) green; exactly 50% orange. The numeric score and percentage are also printed so colour is not the only cue.
- AC-8 Given a Male patient, Then Comorbidities max is taken from the backend response (10) and not hard-coded; the defaults above are used only when the backend omits the max.
- AC-9 Given domains 6 (Body composition) and 7 (Metabolic labs) have no value entered, Then those bars show 'Not entered' (proposed label) with no colour and are excluded from the shown maximum; once at least one value exists the bar appears with its score. The card never shows 0% for a domain that has no value.
- AC-10 Given two or more submitted assessments, Then 'Score over time' lists one row per submitted assessment, newest first: date, points (for example '38 / 77'), percentage, band and change vs the previous one ('↓ 6 points' when points dropped by 6, '↑ N points' when increased, '—' for the first assessment). Equal points show 'No change' (proposed).
- AC-11 Given the history, Then a line chart shows the percentage across assessments in chronological order (oldest left), with text alternative listing date and percentage; with a single assessment the chart is replaced by a single point/summary, not an empty axis.
- AC-12 Given no assessment submitted at all, Then the card shows the status badge and the empty text 'No assessment submitted yet.' (proposed) and no table/chart.
- AC-13 Given scores 15, 16, 30, 31, 50, 51, 70, 71, Then band words follow SHR-013 AC-2 and the boundary values land in the correct band.
- AC-14 Given a backend response with percentage and band that disagree, Then the backend's band is displayed and a console diagnostic (no PHI) is logged once per session.

**Open questions**
1. Endo §4.5 says status 'Complete'; §3.1 badge says 'Onboarding complete'. Implemented as the same badge text. Confirm with BA.
2. Re-take cadence: staff FRD says next mandatory re-take = 3 months after onboarding; the mobile FRD (§10.2) says every 3 months from the last submitted assessment. Backend value is displayed; confirm rule (OD-new-SHR-9).
3. Mobile shows 'Provisional' while questions are skipped or clinic modules are missing; staff FRDs do not. Not rendered until BA confirms.
4. Dates are 'DD MMM' without year; across years ('Onboarded 14 Dec' vs 'Last re-take 14 Mar') may be ambiguous. Kept as FRD.

**Checklist**
- [ ] Dev  [ ] Labels  [ ] Authorization (server scope; read only)  [ ] Audit (N/A)  [ ] Notifications (N/A)  [ ] API adapter (`getOasisSummary`, `getOasisHistory`)  [ ] Accessibility (bars as `role=meter` with aria-valuenow/max and text value, chart with data-table alternative)  [ ] Responsive (bars stack; table scrolls)  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| PATIENT_OASIS_TITLE | Onboarding assessment (OASIS) | Card title |
| PATIENT_OASIS_NOTE | Steps 1–5 are filled by the patient in the app and they can update them any time. Steps 6–7 (body composition, labs) are entered by the clinic. Admin and super-admin can edit all 7. | Card note |
| PATIENT_OASIS_SCORE_LABEL | Obesity Score | Large score caption |
| PATIENT_OASIS_DATES_LABEL | Onboarded {onboarded} · Last re-take {retake} | Dates line |
| PATIENT_OASIS_ONBOARDED_ONLY_LABEL | Onboarded {onboarded} | Dates line when no re-take |
| PATIENT_OASIS_NEXT_RETAKE_LABEL | Next mandatory re-take: {date} | Dates line |
| PATIENT_OASIS_DOMAINS_TITLE | Domains | Section heading (proposed) |
| PATIENT_OASIS_DOMAIN_BODY_WEIGHT_LABEL | Body & weight history | Domain 1 |
| PATIENT_OASIS_DOMAIN_COMORBIDITIES_LABEL | Comorbidities | Domain 2 |
| PATIENT_OASIS_DOMAIN_LIFESTYLE_LABEL | Lifestyle & eating | Domain 3 |
| PATIENT_OASIS_DOMAIN_MENTAL_HEALTH_LABEL | Mental health | Domain 4 |
| PATIENT_OASIS_DOMAIN_QUALITY_OF_LIFE_LABEL | Quality of life | Domain 5 |
| PATIENT_OASIS_DOMAIN_BODY_COMPOSITION_LABEL | Body composition | Domain 6 |
| PATIENT_OASIS_DOMAIN_METABOLIC_LABS_LABEL | Metabolic labs | Domain 7 |
| PATIENT_OASIS_DOMAIN_MAX_LABEL | max {max} | Domain bar caption |
| PATIENT_OASIS_DOMAIN_UP_TO_LABEL | up to {max} | Domains 6–7 caption |
| PATIENT_OASIS_DOMAIN_VALUE_LABEL | {score} / {max} · {percent}% | Bar value text |
| PATIENT_OASIS_DOMAIN_NOT_ENTERED_LABEL (proposed) | Not entered | Domains 6–7 without values |
| PATIENT_OASIS_BAR_ARIA | {domain}: {score} of {max} points | Meter aria-label |
| PATIENT_OASIS_HISTORY_TITLE | Score over time | Table title |
| PATIENT_OASIS_HISTORY_COLUMN_DATE | Date | Column |
| PATIENT_OASIS_HISTORY_COLUMN_POINTS | Points | Column |
| PATIENT_OASIS_HISTORY_COLUMN_PERCENT | Percentage | Column |
| PATIENT_OASIS_HISTORY_COLUMN_BAND | Band | Column |
| PATIENT_OASIS_HISTORY_COLUMN_CHANGE | Change | Column |
| PATIENT_OASIS_POINTS_LABEL | {points} / {max} | Points cell |
| PATIENT_OASIS_CHANGE_DOWN_LABEL | ↓ {n} points | Change cell (lower score) |
| PATIENT_OASIS_CHANGE_UP_LABEL | ↑ {n} points | Change cell |
| PATIENT_OASIS_CHANGE_SAME_LABEL (proposed) | No change | Change cell |
| PATIENT_OASIS_CHART_ARIA | Obesity score percentage over time | Chart aria-label |
| PATIENT_OASIS_CHART_POINT_ARIA | {date}: {percent}% | Chart point text alternative |
| PATIENT_OASIS_EMPTY (proposed) | No assessment submitted yet. | Empty state |
| existing: PATIENT_ONBOARDING_*_BADGE, PATIENT_BAND_*_BADGE, PATIENT_SCORE_VALUE_LABEL, PATIENT_VALUE_NONE_LABEL (SHR-013) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-004-01 | Component | P0 | Any assessment | Render as Endo and Dietitian | Note text exact; no input/button/link to edit | AC-1 |
| TC-SHR-004-02 | Component | P0 | Status fixtures: 3/5, steps 1–5 only, complete | Render | Grey 'Awaiting patient (3/5)'; amber 'Pending clinic · 6–7'; green 'Onboarding complete' | AC-2 |
| TC-SHR-004-03 | Component | P0 | 38/77, 49%, Moderate; and steps 1–5 incomplete | Render | '49', 'Obesity Score', blue 'Moderate'; second case '—' no band | AC-3 |
| TC-SHR-004-04 | Unit | P1 | onboarded 2026-07-14, no re-take; with re-take 2026-10-14 | Format dates | 'Onboarded 14 Jul' + 'Next mandatory re-take: 14 Oct'; second adds 'Last re-take 14 Oct' | AC-4 |
| TC-SHR-004-05 | Unit | P1 | onboarded 2026-08-31 | Fallback next-retake | 30 Nov 2026; backend value overrides when present | AC-5 |
| TC-SHR-004-06 | Component | P0 | Domain scores 7/15, 5/11, 9/18, 7/14, 10/19, 8/20, 6/24 | Render | Order and maxima exact (15,11,18,14,19,20,24); caption 'up to 20'/'up to 24' for 6–7 | AC-6 |
| TC-SHR-004-07 | Unit | P0 | Boundary data: 5/20, 5.2/20, 10/20, 10.2/20, 3.75/15 | Colour function | 25% green; 26% orange; 50% orange; 51% red; exactly 25% green | AC-7 |
| TC-SHR-004-08 | Component | P1 | Male fixture comorbidities 4/10 | Render | Bar 40% orange with 'max 10' from backend | AC-8 |
| TC-SHR-004-09 | Component | P0 | Domain 6 and 7 absent | Render | 'Not entered' with no colour; not 0%; with one value present -> bar shown | AC-9 |
| TC-SHR-004-10 | Component | P0 | History: 14 Jul 44/77 57%, 14 Oct 38/77 49%, newest 08 Dec 32/77 42% | Render | Newest first; change '↓ 6 points' on 14 Oct row, '↓ 6 points' on newest; oldest row '—' | AC-10 |
| TC-SHR-004-11 | Component | P1 | 3 assessments; 1 assessment | Render chart | Left-to-right oldest to newest, text alternative lists '14 Jul: 57%'...; single assessment shows one point summary | AC-11 |
| TC-SHR-004-12 | Component | P2 | No submitted assessments | Render | Badge + 'No assessment submitted yet.' | AC-12 |
| TC-SHR-004-13 | Unit | P0 | percents 15,16,30,31,50,51,70,71 | Band mapping | Minimal, Low, Low, Moderate, Moderate, High, High, Very high | AC-13 |
| TC-SHR-004-14 | Unit | P2 | percent 49 with band 'High' from API | Render | Shows 'High' (backend), diagnostic logged once, no PHI in log | AC-14 |
| TC-SHR-004-15 | Authz | P0 | Out-of-scope patient | Call OASIS API directly | 404 identical to not-found | scope |
| TC-SHR-004-16 | A11y | P1 | Rendered card | Screen reader | Bars announce 'Comorbidities: 4 of 11 points'; chart has data-table alternative | AC-6, AC-11 |
| TC-SHR-004-LBL | Unit | P1 | none | Label check | All keys exist; domain names exact | all |

**Progress notes (2026-12-15)** — Real data now: `history` and `next_retake_due` from the overview feed the score history table, chart and re-take date (rounds without a score are dropped; the card sorts and computes the change itself). The DEMO_ASSESSMENT_HISTORY switch and fixture were removed.
