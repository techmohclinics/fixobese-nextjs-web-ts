# ADM-023 — Assessment section 5: Daily life grid

| Field | Value |
| ----- | ----- |
| Epic | A5 Onboarding assessment record (OASIS, 7 steps) |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-020, ADM-027, SHR-011 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 5.6 Daily Life |

**Description** — Section 5 'Daily life' (Domain 5 'Quality of life impact', 2 questions). Question 1 'Because of Your Weight, How Much Has Each Area Been Affected?' (helper 'Think about the past month. Choose one option for each area.') is a grid: one row per area (Physical activities; Work or daily responsibilities; Social life & relationships; Intimate life or sexual wellbeing; Emotional wellbeing & self-worth), one column per answer (Not at all, A little, Quite a bit, A great deal), with the counter 'N of 5 areas rated' below. All 5 areas must be rated for the section to be complete. Question 2 'Overall Quality of Life Right Now' is a 1–5 rating labelled 'Very poor' (1) to 'Excellent' (5). Open question: how the ERP encodes the grid (five separate question codes vs one object); the guide does not say (`answers` values for kind `single`/`multiple`/`rating` are unspecified), so the adapter must be generated from `assessment.questions`.

**Scope** — In: grid control (keyboard accessible, radio per row), counter, rating, completion rule. Out: Save (ADM-026).

**Acceptance criteria**
- AC-1 Given the grid, When rendered, Then five area rows and four answer columns (Not at all, A little, Quite a bit, A great deal) are shown with exactly one choice per row.
- AC-2 Given N areas are rated, When the user rates, Then the counter reads 'N of 5 areas rated' and updates immediately.
- AC-3 Given fewer than 5 areas are rated, When saved, Then the section is not marked complete (no green dot); with all 5 rated and the overall rating answered per the ERP rule, the dot appears.
- AC-4 Given 'Overall Quality of Life Right Now', When rendered, Then it is a 1–5 rating labelled 'Very poor' at 1 and 'Excellent' at 5.
- AC-5 Given the grid is used with the keyboard, When arrow keys and Tab are used, Then each row is a radio group reachable and operable without a mouse, with row and column names announced.
- AC-6 Given the user lacks `assessment.edit`, When the tab renders, Then the grid is read-only.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_OASIS_S5_TAB | 5 Daily life | Tab |
| ADMIN_OASIS_S5_SECTION_NAME | Daily life | Section name |
| ADMIN_OASIS_S5_DOMAIN_NAME | Quality of life impact | Domain name |
| ADMIN_OASIS_QOL_GRID_LABEL | Because of Your Weight, How Much Has Each Area Been Affected? | Question |
| ADMIN_OASIS_QOL_GRID_HELPER | Think about the past month. Choose one option for each area. | Helper |
| ADMIN_OASIS_QOL_AREA_PHYSICAL | Physical activities | Row |
| ADMIN_OASIS_QOL_AREA_WORK | Work or daily responsibilities | Row |
| ADMIN_OASIS_QOL_AREA_SOCIAL | Social life & relationships | Row |
| ADMIN_OASIS_QOL_AREA_INTIMATE | Intimate life or sexual wellbeing | Row |
| ADMIN_OASIS_QOL_AREA_EMOTIONAL | Emotional wellbeing & self-worth | Row |
| ADMIN_OASIS_QOL_NOT_AT_ALL | Not at all | Column |
| ADMIN_OASIS_QOL_A_LITTLE | A little | Column |
| ADMIN_OASIS_QOL_QUITE_A_BIT | Quite a bit | Column |
| ADMIN_OASIS_QOL_A_GREAT_DEAL | A great deal | Column |
| ADMIN_OASIS_QOL_COUNTER | {n} of 5 areas rated | Counter |
| ADMIN_OASIS_QOL_OVERALL_LABEL | Overall Quality of Life Right Now | Question |
| ADMIN_OASIS_QOL_OVERALL_LOW | Very poor | Rating 1 label |
| ADMIN_OASIS_QOL_OVERALL_HIGH | Excellent | Rating 5 label |
| ADMIN_OASIS_QOL_CELL_ARIA | {area}: {answer} | Radio aria-label |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-023-01 | Component | P1 | Render | Inspect grid | 5 rows x 4 columns, one choice per row | AC-1 |
| TC-ADM-023-02 | Component | P1 | Rate 3 areas | Click | '3 of 5 areas rated' | AC-2 |
| TC-ADM-023-03 | API | P1 | Rate 4 then 5 areas | Save | No dot at 4; dot at 5 (+ overall per ERP) | AC-3 |
| TC-ADM-023-04 | Component | P2 | Render | Inspect rating | 1–5, Very poor / Excellent | AC-4 |
| TC-ADM-023-05 | A11y | P1 | Grid | Keyboard only | Operable; names announced | AC-5 |
| TC-ADM-023-06 | Authz | P0 | No assessment.edit | Open tab | Read-only | AC-6 |
| TC-ADM-023-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-15)** — Built `AnswerGrid`: in section 5 the leading run of single-choice questions that share one option list is drawn as a grid (one row per area, one column per answer, each row its own radio group with the aria-label '{area}: {answer}' so the arrow keys and Tab work), with a live 'N of M rated' counter, the FRD title and helper above, and the overall quality-of-life rating with 'Very poor' / 'Excellent' at its ends. Row and column names come from the ERP question list. Assumption to confirm: the ERP encodes the grid as five separate single-choice questions with the same options (open question in this task); if it sends one object, only `gridRows` and the answer mapping need to change. The green dot after saving comes from the ERP's `complete` flag, not from our count. Read-only users get the answers as text. Not checked in a browser.
