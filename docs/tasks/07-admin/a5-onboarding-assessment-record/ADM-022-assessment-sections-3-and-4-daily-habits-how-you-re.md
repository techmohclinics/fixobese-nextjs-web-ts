# ADM-022 — Assessment sections 3 and 4: Daily habits, How you're feeling

| Field | Value |
| ----- | ----- |
| Epic | A5 Onboarding assessment record (OASIS, 7 steps) |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (answer encoding for multiple-choice is Open question 1 of ADM-021) |
| Depends on | ADM-020, ADM-027, SHR-011 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 5.4 Daily Habits, 5.5 How You're Feeling |

**Description** — Section 3 'Daily habits' (Domain 3 'Physical function, lifestyle & eating behaviours', 6 questions): Mobility & Physical Capacity (helper 'Think about a typical day over the past month.'; No limitation; Some limitation; Significant limitation; Very limited); Sleep Quality (Good sleep; Mildly disrupted; Frequently disrupted; Very poor); Overall Eating Control & Pattern (Balanced; Irregular; Frequent loss of control; Daily loss of control); Specific Eating Patterns (multiple choice, helper 'Select all that apply. If none fit, just continue.'; Strong cravings; Late-night eating; Eating out or ordering in); Planned Physical Activity per Week (150+ minutes; 60–150 minutes; Less than 60 minutes; None); How Often Do You Drink Alcohol? (Never; Once a month or less; Once every 15 days; Once a week; More than once a week). Section 4 'How you're feeling' (Domain 4 'Mental health & motivation', 5 questions) with the note 'These questions are personal. The patient's answers are confidential and help the care team support them better.': Mood Over the Past 2 Weeks (Generally well; Mildly low; Frequently low; Severely low); Body Image and Self-esteem (Comfortable; Occasionally self-conscious; Often distressed; Severely affected); Have You Experienced Weight-related Discrimination or Stigma? (Yes/No, helper 'For example at work, in medical care, or socially.'); Readiness to Make Lasting Lifestyle Changes (in this order: Already making changes; Ready; Thinking about it; Not ready yet); How Confident Are You in Achieving Your Weight Goals? (rating 1–5, 'Not at all' (1) to 'Very confident' (5)). Options come from `portal.assessment.questions` (kind single / multiple / rating); labels are the FRD wording.

**Scope** — In: all controls of both tabs, helpers, note, ordering, read-only mode. Out: Tabs and save (ADM-020, ADM-026).

**Acceptance criteria**
- AC-1 Given section 3, When rendered, Then the six questions appear in FRD order with exactly the listed options and helper texts; 'Specific Eating Patterns' is multi-select and may stay empty.
- AC-2 Given section 4, When rendered, Then the confidentiality note is shown above the questions and the five questions appear in FRD order.
- AC-3 Given 'Readiness to Make Lasting Lifestyle Changes', When rendered, Then the options are in the order Already making changes, Ready, Thinking about it, Not ready yet.
- AC-4 Given the confidence rating, When rendered, Then it is a 1–5 rating labelled 'Not at all' at 1 and 'Very confident' at 5.
- AC-5 Given the stigma question, When rendered, Then it is Yes/No with the helper text, and unanswered is distinguishable from No.
- AC-6 Given the ERP returns 'Choose one of the options.' for an invalid choice, When saved, Then the message appears on the question.
- AC-7 Given the user lacks `assessment.edit`, When the tabs render, Then they are read-only.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_OASIS_S3_TAB | 3 Daily habits | Tab |
| ADMIN_OASIS_S3_SECTION_NAME | Daily habits | Section name |
| ADMIN_OASIS_S3_DOMAIN_NAME | Physical function, lifestyle & eating behaviours | Domain name |
| ADMIN_OASIS_MOBILITY_LABEL | Mobility & Physical Capacity | Question |
| ADMIN_OASIS_MOBILITY_HELPER | Think about a typical day over the past month. | Helper |
| ADMIN_OASIS_MOBILITY_NONE | No limitation | Option |
| ADMIN_OASIS_MOBILITY_SOME | Some limitation | Option |
| ADMIN_OASIS_MOBILITY_SIGNIFICANT | Significant limitation | Option |
| ADMIN_OASIS_MOBILITY_VERY_LIMITED | Very limited | Option |
| ADMIN_OASIS_SLEEP_LABEL | Sleep Quality | Question |
| ADMIN_OASIS_SLEEP_GOOD | Good sleep | Option |
| ADMIN_OASIS_SLEEP_MILD | Mildly disrupted | Option |
| ADMIN_OASIS_SLEEP_FREQUENT | Frequently disrupted | Option |
| ADMIN_OASIS_SLEEP_VERY_POOR | Very poor | Option |
| ADMIN_OASIS_EATING_CONTROL_LABEL | Overall Eating Control & Pattern | Question |
| ADMIN_OASIS_EATING_BALANCED | Balanced | Option |
| ADMIN_OASIS_EATING_IRREGULAR | Irregular | Option |
| ADMIN_OASIS_EATING_FREQUENT_LOSS | Frequent loss of control | Option |
| ADMIN_OASIS_EATING_DAILY_LOSS | Daily loss of control | Option |
| ADMIN_OASIS_EATING_PATTERNS_LABEL | Specific Eating Patterns | Question |
| ADMIN_OASIS_EATING_PATTERNS_HELPER | Select all that apply. If none fit, just continue. | Helper |
| ADMIN_OASIS_PATTERN_CRAVINGS | Strong cravings | Option |
| ADMIN_OASIS_PATTERN_LATE_NIGHT | Late-night eating | Option |
| ADMIN_OASIS_PATTERN_EATING_OUT | Eating out or ordering in | Option |
| ADMIN_OASIS_ACTIVITY_LABEL | Planned Physical Activity per Week | Question |
| ADMIN_OASIS_ACTIVITY_150_PLUS | 150+ minutes | Option |
| ADMIN_OASIS_ACTIVITY_60_150 | 60–150 minutes | Option |
| ADMIN_OASIS_ACTIVITY_UNDER_60 | Less than 60 minutes | Option |
| ADMIN_OASIS_ACTIVITY_NONE | None | Option |
| ADMIN_OASIS_ALCOHOL_LABEL | How Often Do You Drink Alcohol? | Question |
| ADMIN_OASIS_ALCOHOL_NEVER | Never | Option |
| ADMIN_OASIS_ALCOHOL_MONTHLY | Once a month or less | Option |
| ADMIN_OASIS_ALCOHOL_FORTNIGHTLY | Once every 15 days | Option |
| ADMIN_OASIS_ALCOHOL_WEEKLY | Once a week | Option |
| ADMIN_OASIS_ALCOHOL_OVER_WEEKLY | More than once a week | Option |
| ADMIN_OASIS_S4_TAB | 4 How you're feeling | Tab |
| ADMIN_OASIS_S4_SECTION_NAME | How you're feeling | Section name |
| ADMIN_OASIS_S4_DOMAIN_NAME | Mental health & motivation | Domain name |
| ADMIN_OASIS_S4_NOTE | These questions are personal. The patient's answers are confidential and help the care team support them better. | Note |
| ADMIN_OASIS_MOOD_LABEL | Mood Over the Past 2 Weeks | Question |
| ADMIN_OASIS_MOOD_WELL | Generally well | Option |
| ADMIN_OASIS_MOOD_MILDLY_LOW | Mildly low | Option |
| ADMIN_OASIS_MOOD_FREQUENTLY_LOW | Frequently low | Option |
| ADMIN_OASIS_MOOD_SEVERELY_LOW | Severely low | Option |
| ADMIN_OASIS_BODY_IMAGE_LABEL | Body Image and Self-esteem | Question |
| ADMIN_OASIS_BODY_IMAGE_COMFORTABLE | Comfortable | Option |
| ADMIN_OASIS_BODY_IMAGE_SELF_CONSCIOUS | Occasionally self-conscious | Option |
| ADMIN_OASIS_BODY_IMAGE_DISTRESSED | Often distressed | Option |
| ADMIN_OASIS_BODY_IMAGE_SEVERE | Severely affected | Option |
| ADMIN_OASIS_STIGMA_LABEL | Have You Experienced Weight-related Discrimination or Stigma? | Question |
| ADMIN_OASIS_STIGMA_HELPER | For example at work, in medical care, or socially. | Helper |
| ADMIN_OASIS_READINESS_LABEL | Readiness to Make Lasting Lifestyle Changes | Question |
| ADMIN_OASIS_READINESS_ALREADY | Already making changes | Option |
| ADMIN_OASIS_READINESS_READY | Ready | Option |
| ADMIN_OASIS_READINESS_THINKING | Thinking about it | Option |
| ADMIN_OASIS_READINESS_NOT_READY | Not ready yet | Option |
| ADMIN_OASIS_CONFIDENCE_LABEL | How Confident Are You in Achieving Your Weight Goals? | Question |
| ADMIN_OASIS_CONFIDENCE_LOW | Not at all | Rating 1 label |
| ADMIN_OASIS_CONFIDENCE_HIGH | Very confident | Rating 5 label |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-022-01 | Component | P1 | Questions mock | Render tab 3 | 6 questions, options and helpers as FRD; patterns multi-select optional | AC-1 |
| TC-ADM-022-02 | Component | P1 | Questions mock | Render tab 4 | Note then 5 questions | AC-2 |
| TC-ADM-022-03 | Component | P2 | Questions mock | Open readiness | Option order as FRD | AC-3 |
| TC-ADM-022-04 | Component | P1 | Questions mock | Render rating | 1–5 with end labels | AC-4 |
| TC-ADM-022-05 | Component | P1 | Stigma unanswered / No | Render; save | Distinguishable; null vs No sent | AC-5 |
| TC-ADM-022-06 | API | P1 | Mock 422 Choose one of the options. | Save | Message under question | AC-6 |
| TC-ADM-022-07 | Authz | P0 | No assessment.edit | Open tabs | Read-only | AC-7 |
| TC-ADM-022-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-15)** — Sections 3 and 4 use the question-driven editor from ADM-021, so the questions, options and their order come from the ERP list. Added here: the FRD helper lines (Mobility, Specific Eating Patterns, Stigma; weight and waist for section 1), the section 4 confidentiality note, and the 1-5 rating with 'Not at all' / 'Very confident' under its ends. Helpers and rating captions are found by the question's label because the ERP sends neither; a renamed question just loses its helper (`QUESTION_HELPER`, `RATING_ENDS` in `assessment-record.ts`). Stigma is whatever options the ERP lists for it (rendered as radio buttons); unanswered shows none selected. Assumption to confirm: a rating answer is sent as its option code. Not checked in a browser.
