# SHR-013 — Shared patient domain helpers and formatters

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (Dietitian, Endocrinologist, Personal trainer) |
| Type | Task |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | none (pure code) |
| FRD reference | Endo §3.1, §4.1, §4.3, §4.5; Dietitian §4.1; Onboarding FRD (m6) §13.4 |

**Description.** One place for the pure functions every shared surface needs, so a badge, band or date is never formatted twice: onboarding-status derivation, score-band mapping and colour tokens, date/time formatters ('DD MMM', 'Ddd D Mon · HH:MM', 'Today · HH:MM'), identity line, next-visit text, relative-time text, and consultant-role names. All user-visible text is produced through the label catalogue with `{placeholders}`; no string concatenation.

**Scope**
- In: pure TypeScript module (no React), typed enums, label-key resolvers, Intl-based date formatting in the clinic timezone (OD-6; default `Asia/Kolkata` until confirmed), full unit tests.
- Out: React components (SHR-001 and later), API calls, ERPNext mapping.

**Acceptance criteria**
- AC-1 Given `stepsDone = {1..5: 3 of 5 done}`, When `deriveOnboardingStatus` runs, Then it returns `AWAITING_PATIENT` with `done = 3` and the badge text 'Awaiting patient (3/5)' (grey). With all of 1–5 done and 6 or 7 missing it returns `PENDING_CLINIC` ('Pending clinic · 6–7', amber). With all 7 done it returns `COMPLETE` ('Onboarding complete', green).
- AC-2 Given a percentage, When `bandFor(percent)` runs, Then 0–15 -> Minimal, 16–30 -> Low, 31–50 -> Moderate, 51–70 -> High, 71–100 -> Very high; colour tokens are Minimal/Low green, Moderate blue, High amber, Very high red. Inputs outside 0–100 or non-integers are rejected (backend rounds to a whole number).
- AC-3 Given onboarding steps 1–5 are not all complete, When `formatScore` runs, Then it returns '—' (never '0%').
- AC-4 Given a score of 57 and band High, When formatted for the list, Then the text is '57% High'.
- AC-5 Given the visit instant 2026-12-08T09:30 clinic time and "today" = 2026-12-08, When `formatVisitWhen` runs, Then it returns 'Today · 09:30'; for 2026-12-12T14:05 it returns 'Sat 12 Dec · 14:05' ('Ddd D Mon · HH:MM', day without leading zero).
- AC-6 Given a visit on 2026-12-12 14:05 in mode online, When `formatNextVisit` runs, Then it returns '12 Dec · 14:05 · Online' ('DD MMM · HH:MM · In-person/Online'); with no visit it returns '—'.
- AC-7 Given patient `{id:"FXO-0042", sex:"F", age:34, clinic:"Clinic A · Surat"}`, When `formatIdentityLine` runs, Then it returns 'FXO-0042 · F · 34 yrs · Clinic A · Surat'. Unknown sex omits that segment instead of printing 'undefined'.
- AC-8 Given dates are formatted around midnight in the clinic timezone, When a UTC instant of 2026-12-07T19:00:00Z (= 08 Dec 00:30 IST) is formatted, Then the clinic-local date 08 Dec is used, never the browser's timezone.
- AC-9 Given the consultant role enum, When `roleLabelKey(role)` runs, Then Counsellor, Endocrinologist, Dietitian and Personal trainer map to catalogue keys (FRD 'Gym coach' / 'Nutritionist' never appear in UI).
- AC-10 Given a relative past time, When `formatAgo` runs, Then it returns catalogue text such as '2 weeks ago' (unit chosen: <1 min just now, minutes, hours, days, weeks).

**Checklist**
- [x] Dev (pure module + types)  [x] Labels  [x] Authorization (N/A: pure functions)  [x] Audit (N/A)  [x] Notifications (N/A)  [x] API adapter (N/A)  [x] Accessibility (N/A: no UI; colour tokens carry text, not colour alone, see SHR-001)  [x] Responsive (N/A)  [x] Tests written  [x] Docs (formatting table in the notes below)

**UI labels** (defined here; used by SHR-001..SHR-010)

| Key | English value | Where used |
| --- | ------------- | ---------- |
| PATIENT_ONBOARDING_COMPLETE_BADGE | Onboarding complete | List, OASIS card |
| PATIENT_ONBOARDING_PENDING_CLINIC_BADGE | Pending clinic · 6–7 | List, OASIS card |
| PATIENT_ONBOARDING_AWAITING_PATIENT_BADGE | Awaiting patient ({done}/5) | List, OASIS card |
| PATIENT_BAND_MINIMAL_BADGE | Minimal | Score band |
| PATIENT_BAND_LOW_BADGE | Low | Score band |
| PATIENT_BAND_MODERATE_BADGE | Moderate | Score band |
| PATIENT_BAND_HIGH_BADGE | High | Score band |
| PATIENT_BAND_VERY_HIGH_BADGE | Very high | Score band |
| PATIENT_SCORE_VALUE_LABEL | {percent}% {band} | List score cell, OASIS history |
| PATIENT_VALUE_NONE_LABEL | — | Any unset value |
| PATIENT_STATUS_ACTIVE_BADGE | Active | List, header |
| PATIENT_STATUS_INACTIVE_BADGE | Inactive | List, header |
| PATIENT_SEX_FEMALE_LABEL | F | Identity line |
| PATIENT_SEX_MALE_LABEL | M | Identity line |
| PATIENT_IDENTITY_LINE_LABEL | {id} · {sex} · {age} yrs · {clinic} | Header |
| PATIENT_VISIT_MODE_IN_PERSON_LABEL | In-person | Next visit, upcoming visits |
| PATIENT_VISIT_MODE_ONLINE_LABEL | Online | Next visit, upcoming visits |
| PATIENT_NEXT_VISIT_LABEL | {date} · {time} · {mode} | List |
| PATIENT_VISIT_TODAY_LABEL | Today · {time} | Upcoming visits |
| PATIENT_VISIT_DAY_LABEL | {date} · {time} | Upcoming visits ({date} = 'Sat 12 Dec') |
| PATIENT_ROLE_COUNSELLOR_LABEL | Counsellor | Care team, visit role |
| PATIENT_ROLE_ENDOCRINOLOGIST_LABEL | Endocrinologist | Care team, visit role |
| PATIENT_ROLE_DIETITIAN_LABEL | Dietitian | Care team, visit role |
| PATIENT_ROLE_TRAINER_LABEL | Personal trainer | Care team, visit role |
| PATIENT_AGO_JUST_NOW_LABEL (proposed) | Just now | Activity time |
| PATIENT_AGO_MINUTES_LABEL (proposed) | {n} min ago | Activity time |
| PATIENT_AGO_HOURS_LABEL (proposed) | {n} h ago | Activity time |
| PATIENT_AGO_DAYS_LABEL (proposed) | {n} days ago | Activity time |
| PATIENT_AGO_WEEKS_LABEL (proposed) | {n} weeks ago | Activity time ('2 weeks ago' per FRD 4.10) |

If FND/SHELL already defines role-name keys, reuse those and drop `PATIENT_ROLE_*` (record the mapping in the label test).

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-013-01 | Unit | P0 | none | `deriveOnboardingStatus` for done=0,3,5 with step6/7 empty; done=5 + step6 only; all 7 | AWAITING_PATIENT(0), AWAITING_PATIENT(3), PENDING_CLINIC, PENDING_CLINIC, COMPLETE; badge text 'Awaiting patient (3/5)' | AC-1 |
| TC-SHR-013-02 | Unit | P0 | none | `bandFor` for 0,15,16,30,31,50,51,70,71,100 | Minimal,Minimal,Low,Low,Moderate,Moderate,High,High,Very high,Very high | AC-2 |
| TC-SHR-013-03 | Unit | P1 | none | `bandFor(-1)`, `bandFor(101)`, `bandFor(49.5)`, `bandFor(NaN)` | Each throws/returns typed error; no band | AC-2 |
| TC-SHR-013-04 | Unit | P0 | steps 1–5 incomplete | `formatScore` with score 40 and `stepsComplete=false`; with score 57, High, complete | '—'; '57% High' | AC-3, AC-4 |
| TC-SHR-013-05 | Unit | P1 | now = 2026-12-08 10:00 IST | `formatVisitWhen` 09:30 today; 12 Dec 14:05; 9 Dec 00:00 | 'Today · 09:30'; 'Sat 12 Dec · 14:05'; 'Wed 9 Dec · 00:00' | AC-5 |
| TC-SHR-013-06 | Unit | P1 | none | `formatNextVisit` with in-person 05 Jan 08:00, online 12 Dec 14:05, none | '05 Jan · 08:00 · In-person'; '12 Dec · 14:05 · Online'; '—' | AC-6 |
| TC-SHR-013-07 | Unit | P1 | none | `formatIdentityLine` F/34; M/7; sex missing | 'FXO-0042 · F · 34 yrs · Clinic A · Surat'; '... · M · 7 yrs ...'; no 'undefined' and no double separator | AC-7 |
| TC-SHR-013-08 | Unit | P0 | TZ env of test runner set to America/New_York | Format UTC 2026-12-07T19:00:00Z; 2026-12-31T18:30:00Z | '08 Dec' and '01 Jan' (clinic-local, year rollover handled) | AC-8 |
| TC-SHR-013-09 | Unit | P2 | none | `roleLabelKey` for all 4 roles; unknown role | 4 keys resolved; unknown throws | AC-9 |
| TC-SHR-013-10 | Unit | P2 | now fixed | `formatAgo` for 20 s, 5 min, 3 h, 2 d, 15 d | 'Just now','5 min ago','3 h ago','2 days ago','2 weeks ago' | AC-10 |
| TC-SHR-013-LBL | Unit | P1 | none | Label check on the table above | Every key exists in uiLabels.ts and ui-labels-en.json; a missing key fails the check; no hard-coded English in the module | all |

## Implementation notes (2026-12-10)

Module `src/lib/patient/` (`onboarding.ts`, `score.ts`, `datetime.ts`, `identity.ts`, `index.ts`), pure TypeScript, text only through a `LabelTranslator` (`t`) so any component can pass `getUiLabel`. Tests TC-SHR-013-01..10 and -LBL in `src/lib/patient/__tests__/patient-helpers.test.ts` (also run with `TZ=America/New_York`).

| Function | Output |
| -------- | ------ |
| `deriveOnboardingStatus(completedSteps)` | `AWAITING_PATIENT` (done of 1-5, grey), `PENDING_CLINIC` (amber), `COMPLETE` (green); `onboardingBadgeText` gives the label |
| `bandFor(percent)` | Minimal 0-15, Low 16-30, Moderate 31-50, High 51-70, Very high 71-100; `InvalidScoreError` outside 0-100 or not whole; `BAND_TONE` success/info/warning/danger |
| `formatScore(percent, stepsComplete, t)` | `—` until steps 1-5 are done, else `57% High` |
| `formatVisitWhen(instant, now, t)` | `Today · 09:30` or `Sat 12 Dec · 14:05` |
| `formatNextVisit(visit, t)` | `12 Dec · 14:05 · Online` or `—` |
| `formatClinicDate(instant)` | `08 Dec` in the clinic zone |
| `formatIdentityLine(patient, t)` | `FXO-0042 · F · 34 yrs · Clinic A · Surat`; unknown sex omitted |
| `roleLabelKey(role)` | Counsellor, Endocrinologist, Dietitian, Personal trainer; unknown throws |
| `formatAgo(from, now, t)` | Just now, N min ago, N h ago, N days ago, N weeks ago |

- Clinic timezone: `CLINIC_TIMEZONE = "Asia/Kolkata"` (OD-6 default); every function takes an optional zone.
- Role names reuse the existing `COMMON_ROLE_*` keys; only `PATIENT_ROLE_COUNSELLOR_LABEL` was added (the task allowed this).
- Added `PATIENT_IDENTITY_LINE_NO_SEX_LABEL` (`{id} · {age} yrs · {clinic}`) so a missing sex needs no string joining.
- Known wording gap: the proposed "ago" labels give "1 days ago" and "1 weeks ago" (FRD wording kept); ask the BA for singular forms.
