# END-025 — Wellbeing flags list

| Field | Value |
| ----- | ----- |
| Epic | E4 Clinical workflows |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-1 (flags endpoint), OD-new-4 (flag creation owner) |
| Depends on | END-001, END-029, SHR-006 |
| FRD reference | Endocrinologist.txt 7, 7.1; m4.txt (wellbeing check-in rule); DEVELOPMENT_PLAN 5.B.5, 13.3 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Wellbeing logs and flags are not built (ERP C23, C26, C27). The patients list `flag` is always null: show a dash. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**ERP guide v2 (2026-12-15)** — `portal.wellbeing_flags.flags` lists the open flags (capability `wellbeing.view`); the patients list also carries `flag {reasons, since}`. Flags are raised by the ERP when a check-in saves (C23), so the open question about who creates a flag is answered: the system.

**Description** — Clinical -> Wellbeing flags: open red flags from patients in the assigned clinics. A flag is created by the patient app/backend when a daily check-in has mood 'Very bad' or a side effect marked as a red flag in the Complications & side effects master (m4: the log is saved, the endocrinologist gets a flag, the patient sees 'Your care team has been told.'), or when the front desk escalates. The portal lists and actions flags; it does not create them.

**Scope** — In: list, columns, badges, empty state, scope, refresh. Out: creation logic (backend; documented here for fixtures), actions (END-026), Complications master.

**Acceptance criteria**
- AC-1 Given the screen, Then the subtitle reads 'Red-flagged side-effects, hunger and mood from assigned patients' and the columns are Patient, Entry, Hunger / Mood, Since, Current Medication, and row actions.
- AC-2 Given a row, Then Patient shows name and clinic, plus the badge 'Escalated by front desk' when escalated; Entry shows a red badge with side effect and duration (for example 'Persistent nausea · 3 days'); Hunger / Mood shows the patient's latest hunger (Up / Down) and mood (Good / Bad); Since shows the date raised as DD MMM; Current Medication lists ongoing medicines with the current step (for example 'Semaglutide 1.0 mg · once a week'), '—' when none.
- AC-3 Given a mood-only flag ('Very bad') without a side effect, Then Entry shows the mood entry text (proposed 'Mood: Very bad'; OD-new-21) and Hunger / Mood shows the recorded values (the FRD lists Good/Bad; the app also records Okay/Very bad — the portal shows the recorded value).
- AC-4 Given no open flags, Then 'No open wellbeing flags.' is shown.
- AC-5 Given scope, Then only flags of patients in the assigned clinics are returned (server-side); a flag of another clinic is never visible nor actionable.
- AC-6 Given the list order, Then newest 'Since' first (proposed); a patient with two open flags has two rows.
- AC-7 Given a flag is created in the patient app while the page is open, Then the list shows it after the next refresh/poll or notification (no stale cache beyond 60 s; proposed).
- AC-8 Given the data fetch fails, Then the shared error state with Retry appears; a loading skeleton shows while loading.
- AC-9 Given current medication requires dose history, Then it is read from the same source as END-022 (no duplicate calculation of status).

**Checklist** — [x] Dev  [x] Labels  [x] Authorization (clinic scope server-side)  [x] Audit (n/a, read)  [x] Notifications (END-028)  [x] API adapter  [x] Accessibility (badge text, table semantics)  [x] Responsive  [x] Tests written  [x] Docs (flag creation rule for fixtures)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_FLAGS_TITLE | Wellbeing flags | Page title |
| ENDO_FLAGS_SUBTITLE | Red-flagged side-effects, hunger and mood from assigned patients | Subtitle |
| ENDO_FLAGS_COLUMN_PATIENT | Patient | Column |
| ENDO_FLAGS_COLUMN_ENTRY | Entry | Column |
| ENDO_FLAGS_COLUMN_HUNGER_MOOD | Hunger / Mood | Column |
| ENDO_FLAGS_COLUMN_SINCE | Since | Column |
| ENDO_FLAGS_COLUMN_MEDICATION | Current Medication | Column |
| ENDO_FLAGS_ESCALATED_BADGE | Escalated by front desk | Badge |
| ENDO_FLAGS_ENTRY_TEXT | {effect} · {duration} | Entry badge ('Persistent nausea · 3 days') |
| ENDO_FLAGS_ENTRY_MOOD | Mood: {mood} | Mood-only flag (proposed) |
| ENDO_FLAGS_HUNGER_UP | Up | Value |
| ENDO_FLAGS_HUNGER_DOWN | Down | Value |
| ENDO_FLAGS_HUNGER_LABEL | Hunger | Prefix |
| ENDO_FLAGS_MOOD_LABEL | Mood | Prefix |
| ENDO_FLAGS_MOOD_GOOD | Good | Value |
| ENDO_FLAGS_MOOD_OKAY | Okay | Value (proposed) |
| ENDO_FLAGS_MOOD_BAD | Bad | Value |
| ENDO_FLAGS_MOOD_VERY_BAD | Very bad | Value (proposed) |
| ENDO_FLAGS_MEDICATION_LINE | {medicine} {dose} · {frequency} | Medication line |
| ENDO_FLAGS_EMPTY | No open wellbeing flags. | Empty state |
| ENDO_FLAGS_LOAD_ERROR | Wellbeing flags couldn't be loaded. | Error (proposed) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-025-01 | Component | P1 | Page | Read subtitle/columns | Exact subtitle; 5 columns | AC-1 |
| TC-END-025-02 | Component | P0 | Flag: Anita Shah, Clinic A, escalated, 'Persistent nausea' 3 days, hunger Up, mood Bad, since 05 Dec, Semaglutide 1.0 mg weekly | Render | All cells per FRD formats incl. badge and 'Since 05 Dec' | AC-2 |
| TC-END-025-03 | Component | P1 | Mood 'Very bad' without side effect; patient without meds | Render | Mood entry text; medication '—' | AC-3 |
| TC-END-025-04 | Component | P1 | No flags | Render | 'No open wellbeing flags.' | AC-4 |
| TC-END-025-05 | Authz | P0 | Flags in A (2) and B (1) | List as Clinic A endocrinologist | Only 2; GET flag of B -> 404/403 | AC-5 |
| TC-END-025-06 | Component | P2 | 2 open flags same patient; different dates | Render | 2 rows newest first | AC-6 |
| TC-END-025-07 | E2E | P1 | Patient app fixture creates flag with mood 'Very bad' | Refresh/poll | Row appears within 60 s; with red-flag side effect also appears; with 'Bad' mood only does not | AC-7 |
| TC-END-025-08 | Component | P2 | API 500 / slow | Render | Error + Retry / skeleton | AC-8 |
| TC-END-025-09 | Unit | P1 | Same dose history as END-022 | Compare | Same current step text | AC-9 |
| TC-END-025-LBL | Component | P1 | Labels | Label check | Pass | all |

**Progress notes (2026-12-15)** — Built: `/wellbeing-flags` lists open flags (`portal.wellbeing_flags.flags`), 60 s refresh and on focus, paging 20. Entry text uses the ERP `reason` and `days` (`days` 0 shows the reason alone). Mood maps Very good/Good to Good, Bad/Very bad to Bad. The ERP has one open flag per patient, so AC-6 (two rows for one patient) cannot occur.
