# ADM-021 — Assessment sections 1 and 2: About you, Your health

| Field | Value |
| ----- | ----- |
| Epic | A5 Onboarding assessment record (OASIS, 7 steps) |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | Encoding of multiple-choice and unit-object answers is not given by the ERP guide (Open question 1); a typed assumption from `assessment.questions` is used |
| Depends on | ADM-020, ADM-027, SHR-011 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 5.2 About You, 5.3 Your Health; ERP guide portal.assessment.questions / get / save |

**Description** — ERP facts used: `portal.assessment.questions` (capability `assessment.view`) gives sections, question codes, options, `low`/`high`/`unit`, `female_only`; `portal.assessment.get` returns `answers`, `answers_modified`, `badges`, `complete`, `derived`, `labs`, `score`; `portal.assessment.save` needs `assessment.edit` (labs also need `lab_value.record`; `sex` also needs `patient.edit_demographics`). Section 1 'About you' (Domain 1, 4 questions plus sex): Biological Sex (Male/Female, helper 'Taken from the patient's profile (Gender).'; changing it also updates the profile Gender and hides the PCOS question when Male); Current Weight with a kg / lb toggle (helper 'Your best estimate is fine. Staff can help you measure.'; stored in kg, lb converted with 1 kg = 2.20462 lb and the stored kg value shown below); Height with a cm / ft / in toggle (stored in cm); Waist with a cm / in toggle (helper 'Measure around your body at the level of your navel. Not sure how? Staff can measure this for you.'; stored in cm); Weight Change Over the Last 12 Months (Stable or lost weight; Gained 1–5 kg; Gained 6–10 kg; Gained more than 10 kg); Previous Serious Weight-loss Attempts (None; 1–2 attempts; 3–5 attempts; More than 5 attempts). Section 2 'Your health' (Domain 2, 2 questions): Do You Have Any of These Conditions? (the eight conditions, each Yes/No in the admin form: Type 2 diabetes or pre-diabetes; High blood pressure (hypertension); High cholesterol or triglycerides (dyslipidaemia); Sleep apnea or heavy snoring with daytime sleepiness; Fatty liver disease (NAFLD / MASLD); PCOS or irregular menstrual cycles related to weight - female patients only; Joint pain or osteoarthritis worsened by weight; Acid reflux or heartburn (GERD)); Heart Disease or Stroke History (None; Risk factors only; Past heart attack or stroke). FRD vs ERP ranges: FRD weight 30–300 kg, height 100–230 cm, waist 40–200 cm, while the Home FRD gives patient ranges 30–250 kg, 120–220 cm, 50–200 cm for readings (ADM-032): the assessment form takes `low`/`high`/`unit` from `assessment.questions` (the ERP is the source) and the message is the ERP one ('Enter a number from {low} to {high} {unit}.'). Mandatory for the section to be complete: weight, height and waist.

**Scope** — In: fields, unit toggles and conversion, option lists from the questions endpoint, sex/PCOS rule, field-level errors from the ERP. Out: Tabs and save (ADM-020, ADM-026), review (ADM-025).

**Acceptance criteria**
- AC-1 Given Biological Sex, When it is changed, Then the helper 'Taken from the patient's profile (Gender).' shows, the PCOS question is hidden for Male (it is `female_only`) and the value is sent as `sex` only if the user holds `patient.edit_demographics`; otherwise the control is read-only.
- AC-2 Given Current Weight in lb, When the user types a value, Then it is converted with 1 kg = 2.20462 lb, the stored kg value is shown below the field and kg is what is sent.
- AC-3 Given Height in ft/in or cm and Waist in in or cm, When typed, Then the value is converted to cm (stored in cm) and shown.
- AC-4 Given a number outside the `low`..`high` range of the question, When Save returns the ERP error, Then the field shows 'Enter a number from {low} to {high} {unit}.' and the tab is marked with an error.
- AC-5 Given the single-choice questions (weight change, weight-loss attempts, heart disease or stroke history), When rendered, Then exactly the FRD options are shown, taken from the question's option list (code, label); an option the ERP does not list is not offered.
- AC-6 Given the conditions question, When rendered, Then each of the eight conditions is a Yes/No control and an unanswered condition is distinguishable from 'No'.
- AC-7 Given weight, height and waist are all entered, When the section is saved, Then the tab shows the green dot; with any one missing it does not.
- AC-8 Given the user lacks `assessment.edit`, When the tab renders, Then all controls are read-only.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_OASIS_S1_TAB | 1 About you | Tab |
| ADMIN_OASIS_S2_TAB | 2 Your health | Tab |
| ADMIN_OASIS_S1_SECTION_NAME | About you | Section name |
| ADMIN_OASIS_S1_DOMAIN_NAME | Body measurements & weight history | Domain name |
| ADMIN_OASIS_S1_DESCRIPTION | Share your measurements and weight history to help shape your custom program. | Section description |
| ADMIN_OASIS_SEX_LABEL | Biological Sex | Field label |
| ADMIN_OASIS_SEX_HELPER | Taken from the patient's profile (Gender). | Helper |
| ADMIN_OASIS_WEIGHT_LABEL | Current Weight | Field label |
| ADMIN_OASIS_WEIGHT_HELPER | Your best estimate is fine. Staff can help you measure. | Helper |
| ADMIN_OASIS_WEIGHT_STORED_LABEL | Stored as {value} kg | Under weight when lb |
| ADMIN_OASIS_HEIGHT_LABEL | Height | Field label |
| ADMIN_OASIS_WAIST_LABEL | Waist | Field label |
| ADMIN_OASIS_WAIST_HELPER | Measure around your body at the level of your navel. Not sure how? Staff can measure this for you. | Helper |
| ADMIN_OASIS_UNIT_KG | kg | Unit toggle |
| ADMIN_OASIS_UNIT_LB | lb | Unit toggle |
| ADMIN_OASIS_UNIT_CM | cm | Unit toggle |
| ADMIN_OASIS_UNIT_FT | ft | Unit toggle |
| ADMIN_OASIS_UNIT_IN | in | Unit toggle |
| ADMIN_OASIS_WEIGHT_CHANGE_LABEL | Weight Change Over the Last 12 Months | Question |
| ADMIN_OASIS_WEIGHT_CHANGE_STABLE | Stable or lost weight | Option |
| ADMIN_OASIS_WEIGHT_CHANGE_GAINED_1_5 | Gained 1–5 kg | Option |
| ADMIN_OASIS_WEIGHT_CHANGE_GAINED_6_10 | Gained 6–10 kg | Option |
| ADMIN_OASIS_WEIGHT_CHANGE_GAINED_OVER_10 | Gained more than 10 kg | Option |
| ADMIN_OASIS_ATTEMPTS_LABEL | Previous Serious Weight-loss Attempts | Question |
| ADMIN_OASIS_ATTEMPTS_NONE | None | Option |
| ADMIN_OASIS_ATTEMPTS_1_2 | 1–2 attempts | Option |
| ADMIN_OASIS_ATTEMPTS_3_5 | 3–5 attempts | Option |
| ADMIN_OASIS_ATTEMPTS_OVER_5 | More than 5 attempts | Option |
| ADMIN_OASIS_S2_SECTION_NAME | Your health | Section name |
| ADMIN_OASIS_S2_DOMAIN_NAME | Obesity-related health conditions | Domain name |
| ADMIN_OASIS_CONDITIONS_LABEL | Do You Have Any of These Conditions? | Question |
| ADMIN_OASIS_CONDITION_DIABETES | Type 2 diabetes or pre-diabetes | Condition |
| ADMIN_OASIS_CONDITION_HYPERTENSION | High blood pressure (hypertension) | Condition |
| ADMIN_OASIS_CONDITION_DYSLIPIDAEMIA | High cholesterol or triglycerides (dyslipidaemia) | Condition |
| ADMIN_OASIS_CONDITION_SLEEP_APNEA | Sleep apnea or heavy snoring with daytime sleepiness | Condition |
| ADMIN_OASIS_CONDITION_FATTY_LIVER | Fatty liver disease (NAFLD / MASLD) | Condition |
| ADMIN_OASIS_CONDITION_PCOS | PCOS or irregular menstrual cycles related to weight — female patients only | Condition |
| ADMIN_OASIS_CONDITION_JOINT_PAIN | Joint pain or osteoarthritis worsened by weight | Condition |
| ADMIN_OASIS_CONDITION_GERD | Acid reflux or heartburn (GERD) | Condition |
| ADMIN_OASIS_YES_LABEL | Yes | Yes/No control |
| ADMIN_OASIS_NO_LABEL | No | Yes/No control |
| ADMIN_OASIS_HEART_LABEL | Heart Disease or Stroke History | Question |
| ADMIN_OASIS_HEART_NONE | None | Option |
| ADMIN_OASIS_HEART_RISK_FACTORS | Risk factors only | Option |
| ADMIN_OASIS_HEART_PAST_EVENT | Past heart attack or stroke | Option |
| ADMIN_OASIS_RANGE_ERROR | Enter a number from {low} to {high} {unit}. | Number error (ERP wording) |
| ADMIN_OASIS_CHOOSE_OPTION_ERROR | Choose one of the options. | Choice error (ERP wording) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-021-01 | Component | P0 | Patient Male then Female | Toggle sex | PCOS hidden for Male; sex sent only with patient.edit_demographics | AC-1 |
| TC-ADM-021-02 | Unit | P0 | 220.462 lb | Type in lb | 100.0 kg stored/shown; payload kg | AC-2 |
| TC-ADM-021-03 | Unit | P1 | 5 ft 7 in; 33 in | Type | 170.2 cm; 83.8 cm stored | AC-3 |
| TC-ADM-021-04 | API | P0 | Mock 422 weight 29 kg | Save | 'Enter a number from 30 to 300 kg.' on field | AC-4 |
| TC-ADM-021-05 | Component | P1 | Questions mock with options | Render | Only listed options, FRD wording | AC-5 |
| TC-ADM-021-06 | Component | P1 | 8 conditions | Answer 7 | Unanswered distinguishable from No | AC-6 |
| TC-ADM-021-07 | API | P1 | Weight, height, waist saved | Save then reload | Green dot; missing one → no dot | AC-7 |
| TC-ADM-021-08 | Authz | P0 | No assessment.edit | Open tab | Read-only | AC-8 |
| TC-ADM-021-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-15)** — Built as a question-driven editor so the same code serves sections 1 to 6: number fields (with a unit toggle and kg/lb, cm/in/ft+in conversion, the stored value shown under the field), single choice and rating (radio buttons from the ERP option list), multiple choice (checkboxes; Yes/No pairs for section 2, where an unanswered question shows neither selected and answering one makes the rest No), Biological Sex (radio, changeable only with `patient.edit_demographics`, hides female-only options such as PCOS for Male). Labels, options, ranges and units come from `portal.assessment.questions`, not from our label table, so the ADMIN_OASIS_S1_* label rows in this task are not used. Assumptions to confirm with the ERP: numbers are sent already converted to the stored unit (no unit object); a multiple-choice answer is a list of option codes; a rating answer is its option code. Field errors from the ERP map to fixed codes and are worded with the question's low/high/unit. A basic save (`POST /api/patients/{id}/assessment`) was needed to use the editors; ADM-026 still owns the richer save behaviour. Not checked in a browser (no Admin test account).
