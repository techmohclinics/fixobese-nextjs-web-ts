# SHR-006 — Adherence (30 days) and Wellbeing (last 3)

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-5 (medication adherence stays hidden until the client confirms) |
| Depends on | SHR-002, SHR-011, SHR-013 |
| FRD reference | Endo §4.7, §4.8, §12 (Dose-taken tracking out of scope); Dietitian §5.1 ('Diet, Activity and Medication percentages'); m4 §5 |

**ERP guide v2 (2026-12-15)** — The overview cards that were null are filled: `wellbeing` (last 3 check-ins: date, side effects text, flag) and `diet_adherence` ({logged, planned, percent, days}); `null` without `wellbeing.view` / `food_log.view`. `portal.wellbeing.history` gives the last ten logs with mood and hunger. Not built yet.

**Description.** Two read-only cards. Adherence shows 30-day Diet and Activity bars (%). Medication adherence is deliberately not rendered (the patient app cannot mark doses as taken). Wellbeing shows the last three daily check-ins with a 'Flag' badge on red-flag entries.

**Scope**
- In: Adherence card (Diet, Activity), Wellbeing card, empty/loading/error, shared by all roles.
- Out: Medication adherence (OD-5), calculation of percentages (backend), wellbeing history calendar, flag actioning (END).

**Conflict note.** Dietitian FRD §5.1 lists 'Diet, Activity and Medication'; Endocrinologist FRD §4.7 and plan §13.3 say Medication is not shown. This backlog follows Endo FRD/plan (OD-5): the component has no medication prop at all; adding it later is a new task, not a flag flip.

**Acceptance criteria**
- AC-1 Given the Adherence card, Then it is titled 'Adherence (30 days)' and shows exactly two bars: 'Diet' and 'Activity', each with a whole-number percentage; no 'Medication' row exists in any role.
- AC-2 Given Diet adherence 75 (planned meals logged from the diet plan ÷ planned meals) and Activity adherence 60 (trainer exercises done by patient or trainer ÷ trainer exercises planned, rest days excluded), Then the bars show '75%' and '60%'. Percentages come from the backend, rounded to whole numbers; the UI performs no calculation.
- AC-3 Given the patient has no published diet plan (Diet) or no planned trainer exercises in the period (Activity), Then that bar shows '—' with the caption 'No plan' (proposed) instead of 0%.
- AC-4 Given a value of 0 (plan exists, nothing done), Then 0% is shown (distinct from '—').
- AC-5 Given values above 100 or below 0 from the backend, Then they are clamped to 0–100 for bar length and a diagnostic is logged once.
- AC-6 Given the Wellbeing card, Then it is titled 'Wellbeing (last 3)' and lists up to 3 most recent daily check-ins, newest first: date ('DD MMM') and the side-effect text (for example 'Nausea, Fatigue'); when none were selected the text is 'No side effects'.
- AC-7 Given a check-in is a red flag (red-flag side effect or mood 'Very bad' flag), Then a 'Flag' badge is shown on that entry.
- AC-8 Given fewer than three check-ins, Then only existing ones are listed; given none, Then 'Nothing logged yet.' (proposed, from the app wording) is shown.
- AC-9 Given free text from the patient (up to 120 characters), Then it is rendered as plain text (escaped; no HTML) and long words wrap.
- AC-10 Given staff roles, Then both cards are read-only (no edit, no action controls).

**Checklist**
- [ ] Dev  [ ] Labels  [ ] Authorization (server scope)  [ ] Audit (N/A)  [ ] Notifications (N/A)  [ ] API adapter (`getAdherence30d`, `getRecentWellbeing`)  [ ] Accessibility (bars as meters with text; badge text not colour alone)  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| PATIENT_ADHERENCE_TITLE | Adherence (30 days) | Card title |
| PATIENT_ADHERENCE_DIET_LABEL | Diet | Bar |
| PATIENT_ADHERENCE_ACTIVITY_LABEL | Activity | Bar |
| PATIENT_ADHERENCE_VALUE_LABEL | {percent}% | Bar value |
| PATIENT_ADHERENCE_NO_PLAN_LABEL (proposed) | No plan | Caption when not measurable |
| PATIENT_ADHERENCE_BAR_ARIA | {metric} adherence: {percent}% | Meter aria-label |
| PATIENT_WELLBEING_TITLE | Wellbeing (last 3) | Card title |
| PATIENT_WELLBEING_FLAG_BADGE | Flag | Badge |
| PATIENT_WELLBEING_NO_SIDE_EFFECTS_LABEL | No side effects | Entry text |
| PATIENT_WELLBEING_ENTRY_LABEL | {date} · {text} | Entry |
| PATIENT_WELLBEING_EMPTY (proposed) | Nothing logged yet. | Empty state |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-006-01 | Component | P0 | Any role | Render Adherence | Exactly 2 bars; text 'Medication' absent anywhere in DOM; title exact | AC-1 |
| TC-SHR-006-02 | Component | P0 | diet 75, activity 60 | Render | '75%', '60%' with bar lengths 75/60 | AC-2 |
| TC-SHR-006-03 | Component | P1 | diet null (no plan), activity 0 | Render | Diet '—' + 'No plan'; Activity '0%' | AC-3, AC-4 |
| TC-SHR-006-04 | Unit | P2 | values 130 and -5 | Render | Bars 100% / 0%, one diagnostic | AC-5 |
| TC-SHR-006-05 | Component | P0 | Check-ins 08 Dec 'Nausea, Fatigue'; 07 Dec none; 06 Dec 'Persistent nausea' flagged; 05 Dec older | Render | 3 newest listed; 'No side effects' for 07 Dec; 'Flag' badge on 06 Dec; 05 Dec absent | AC-6, AC-7 |
| TC-SHR-006-06 | Component | P1 | 2 check-ins; 0 check-ins | Render | 2 rows; 'Nothing logged yet.' | AC-8 |
| TC-SHR-006-07 | Component | P1 | Text `<img src=x onerror=alert(1)>` (120 chars max) | Render | Shown as literal text; no script; wraps | AC-9 |
| TC-SHR-006-08 | Authz | P0 | Out-of-scope patient | Direct API | 404 same as SHR-002 | scope |
| TC-SHR-006-09 | Component | P1 | API 500 on wellbeing only | Render | Wellbeing error + Try again; Adherence unaffected | error state |
| TC-SHR-006-LBL | Unit | P1 | none | Label check | Keys exist; no hard-coded text | all |

**Progress notes (2026-12-15)** — Built: `AdherenceCard` (Diet from `diet_adherence.percent`; Activity shows a dash and 'Not available yet' because the ERP has no activity source) and `WellbeingCard` (last 3 check-ins, Flag badge, 'No side effects' for the ERP dash). Both are hidden when the ERP sends `null` (no capability). No Medication bar (OD-5). Gap: Activity needs a trainer-exercise adherence field from the ERP.
